"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CreatableSelect } from "@/components/ui/creatable-select";
import { CustomSelect } from "@/components/ui/custom-select";
import { Checkbox } from "@/components/ui/checkbox";
import { useGetToursQuery, useGetTourByIdQuery } from "@/features/tours/api/tours-api";
import {
  useGetStaffCustomersQuery,
  useCreateStaffBookingMutation,
  useGenerateStaffPaymentLinkMutation,
} from "@/features/admin/api/admin-api";
import {
  Calendar,
  Compass,
  CheckCircle2,
  AlertCircle,
  Loader2,
  UserPlus,
  ArrowRight,
  Eye,
  Link as LinkIcon,
  Copy,
  Share2,
  Check,
  Tag,
} from "lucide-react";

export interface StaffBookingSuccessSummary {
  bookingId: string;
  reference: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string | null;
  tourName: string;
  travelDate: string;
  guestSummary: string;
  finalPrice: number;
  currency: string;
  status: string;
  paymentStatus: string;
  requiresApproval?: boolean;
  requestedDiscountAmount?: number;
  proposedFinalPrice?: number;
}

interface CreateStaffBookingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (bookingId: string) => void;
  onViewBookingDetails?: (bookingId: string) => void;
}

function formatCurrency(amount: number, currency: string = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency || "USD",
      minimumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function formatDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export function CreateStaffBookingDialog({
  isOpen,
  onClose,
  onSuccess,
  onViewBookingDetails,
}: CreateStaffBookingDialogProps) {
  const tomorrow = React.useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split("T")[0];
  }, []);

  // Customer state
  const [customerMode, setCustomerMode] = React.useState<"NEW" | "EXISTING">("NEW");
  const [selectedCustomerId, setSelectedCustomerId] = React.useState("");
  const [customerName, setCustomerName] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");

  // Tour and Schedule state
  const [selectedTourId, setSelectedTourId] = React.useState("");
  const [selectedPackageId, setSelectedPackageId] = React.useState("");
  const [packageQuantity, setPackageQuantity] = React.useState(1);
  const [selectedTimeSlotId, setSelectedTimeSlotId] = React.useState("");
  const [selectedPickupZoneId, setSelectedPickupZoneId] = React.useState("");
  const [isPrivateTransfer, setIsPrivateTransfer] = React.useState(false);
  const [hotelName, setHotelName] = React.useState("");
  const [roomNumber, setRoomNumber] = React.useState("");
  const [pickupPoint, setPickupPoint] = React.useState("");
  const [travelDate, setTravelDate] = React.useState(tomorrow);
  const [adults, setAdults] = React.useState(2);
  const [children, setChildren] = React.useState(0);
  const [infants, setInfants] = React.useState(0);
  const [notes, setNotes] = React.useState("");

  // Discount state
  const [isDiscountEnabled, setIsDiscountEnabled] = React.useState(false);
  const [discountType, setDiscountType] = React.useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = React.useState("");
  const [discountReason, setDiscountReason] = React.useState("");

  // UI status state
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [createdSummary, setCreatedSummary] = React.useState<StaffBookingSuccessSummary | null>(null);
  const [generatedPaymentUrl, setGeneratedPaymentUrl] = React.useState<string | null>(null);
  const [paymentExpiry, setPaymentExpiry] = React.useState<string | null>(null);
  const [paymentLinkError, setPaymentLinkError] = React.useState<string | null>(null);
  const [isCopied, setIsCopied] = React.useState(false);

  // Queries
  const {
    data: toursData,
    isLoading: isToursLoading,
    isError: isToursError,
  } = useGetToursQuery({ page: 1, limit: 50 }, { skip: !isOpen });

  const {
  data: customersData,
  isLoading: isCustomersLoading,
  isError: isCustomersError,
} = useGetStaffCustomersQuery(
  { limit: 50 },
  { skip: !isOpen }
);

  // Mutations
  const [createStaffBooking, { isLoading: isCreatingBooking }] =
    useCreateStaffBookingMutation();
  const [generateStaffPaymentLink, { isLoading: isGeneratingPaymentLink }] =
    useGenerateStaffPaymentLinkMutation();

  const tours = toursData?.data || [];
  const existingCustomers = customersData?.data?.items || [];

  const tourOptions = React.useMemo(() => {
    return tours.map((t) => ({
      value: t.id,
      label: `${t.title} (${formatCurrency(t.price?.amount ?? 0, t.price?.currency || "USD")})`,
    }));
  }, [tours]);

  const customerOptions = React.useMemo(() => {
    return existingCustomers.map((c) => ({
      value: c.id,
      label: `${c.name} — ${c.email}${c.phone ? ` (${c.phone})` : ""}`,
    }));
  }, [existingCustomers]);

  const toursErrorMessage = isToursError
    ? "Failed to load tours. Please retry."
    : null;

  const customersErrorMessage = isCustomersError
    ? "Failed to load existing customers."
    : null;

  // Reset state on open
  React.useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setCreatedSummary(null);
      setGeneratedPaymentUrl(null);
      setPaymentExpiry(null);
      setPaymentLinkError(null);
      setIsCopied(false);
      setIsDiscountEnabled(false);
      setDiscountType("PERCENTAGE");
      setDiscountValue("");
      setDiscountReason("");
    }
  }, [isOpen]);

  // Auto-select first customer in existing customer mode if none selected
  React.useEffect(() => {
    if (customerMode === "EXISTING" && !selectedCustomerId && existingCustomers.length > 0) {
      setSelectedCustomerId(existingCustomers[0].id);
    }
  }, [customerMode, selectedCustomerId, existingCustomers]);

  // Auto-select first tour if none selected
  React.useEffect(() => {
    if (!selectedTourId && tours.length > 0) {
      setSelectedTourId(tours[0].id);
    }
  }, [selectedTourId, tours]);

  const {
    data: selectedTourDetail,
  } = useGetTourByIdQuery(selectedTourId, {
    skip: !isOpen || !selectedTourId,
  });

  const selectedTour = React.useMemo(() => {
    const detail =
      selectedTourDetail && selectedTourDetail.id === selectedTourId
        ? selectedTourDetail
        : null;
    return detail || tours.find((t) => t.id === selectedTourId) || null;
  }, [selectedTourDetail, tours, selectedTourId]);

  // Detect package-specific tour types (mirrors public /checkout rules)
  const isElephantTour = Boolean(
    (selectedTour?.pricingType === "PER_PERSON" &&
      selectedTour?.packages &&
      selectedTour.packages.length > 0) ||
      /elephant/i.test(selectedTour?.title || "") ||
      /elephant/i.test(selectedTour?.categoryName || "")
  );
  const isPackageTour = Boolean(
    !isElephantTour &&
      (selectedTour?.pricingType === "PER_PACKAGE" ||
        (selectedTour?.packages && selectedTour.packages.length > 0))
  );
  const selectedEditorType = String(
    selectedTour?.editorType ||
      (selectedTour?.metadata as Record<string, unknown> | undefined)?.editorType ||
      ""
  ).toUpperCase();
  const isAtvTour = Boolean(
    isPackageTour &&
      (selectedEditorType === "ATV" || /\batv\b/i.test(selectedTour?.title || ""))
  );
  const isBuggyTour = Boolean(
    isPackageTour &&
      (selectedEditorType === "BUGGY" || /\bbuggy\b/i.test(selectedTour?.title || ""))
  );
  const isJetskiTour = Boolean(
    isPackageTour &&
      (selectedEditorType === "JETSKI" ||
        selectedEditorType === "ATV" ||
        selectedEditorType === "BUGGY" ||
        isAtvTour ||
        isBuggyTour ||
        /jet\s*ski/i.test(selectedTour?.title || "") ||
        /jet\s*ski/i.test(selectedTour?.categoryName || ""))
  );
  const effectivePackageQuantity = isJetskiTour ? packageQuantity : 1;

  // Reset package/session/pickup selections when tour changes
  React.useEffect(() => {
    setSelectedPackageId("");
    setPackageQuantity(1);
    setSelectedTimeSlotId("");
    setSelectedPickupZoneId("");
    setIsPrivateTransfer(false);
  }, [selectedTourId]);

  // Auto-select first active package, time slot, and pickup zone when tour details load
  React.useEffect(() => {
    if (!selectedTour) return;
    if (selectedTour.packages && selectedTour.packages.length > 0 && !selectedPackageId) {
      const firstPkg = selectedTour.packages.find((p) => p.isActive) || selectedTour.packages[0];
      if (firstPkg) setSelectedPackageId(firstPkg.id);
    }
    if (selectedTour.timeSlots && selectedTour.timeSlots.length > 0 && !selectedTimeSlotId) {
      const firstSlot = selectedTour.timeSlots.find((s) => s.isActive) || selectedTour.timeSlots[0];
      if (firstSlot) setSelectedTimeSlotId(firstSlot.id);
    }
    if (selectedTour.pickupZones && selectedTour.pickupZones.length > 0 && !selectedPickupZoneId) {
      const firstZone = selectedTour.pickupZones.find((z) => z.isActive) || selectedTour.pickupZones[0];
      if (firstZone) setSelectedPickupZoneId(firstZone.id);
    }
  }, [selectedTour, selectedPackageId, selectedTimeSlotId, selectedPickupZoneId]);

  const selectedPackage = React.useMemo(() => {
    if (!selectedTour?.packages || selectedTour.packages.length === 0) return null;
    return selectedTour.packages.find((p) => p.id === selectedPackageId) || selectedTour.packages[0] || null;
  }, [selectedTour?.packages, selectedPackageId]);

  const selectedTimeSlot = React.useMemo(() => {
    if (!selectedTour?.timeSlots || selectedTour.timeSlots.length === 0) return null;
    return selectedTour.timeSlots.find((s) => s.id === selectedTimeSlotId) || selectedTour.timeSlots[0] || null;
  }, [selectedTour?.timeSlots, selectedTimeSlotId]);

  const selectedPickupZone = React.useMemo(() => {
    if (!selectedTour?.pickupZones || selectedTour.pickupZones.length === 0) return null;
    return selectedTour.pickupZones.find((z) => z.id === selectedPickupZoneId) || null;
  }, [selectedTour?.pickupZones, selectedPickupZoneId]);

  const minPax = selectedPackage?.minPax ?? 1;
  const maxPax = (selectedPackage?.maxCapacity ?? 8) * effectivePackageQuantity;

  React.useEffect(() => {
    if (isPackageTour && selectedPackage) {
      const min = selectedPackage.minPax ?? 1;
      const max = (selectedPackage.maxCapacity ?? 8) * effectivePackageQuantity;
      setAdults((prev) => Math.max(min, Math.min(max, prev)));
      setChildren(0);
      setInfants(0);
    }
  }, [isPackageTour, selectedPackage, effectivePackageQuantity]);

  // Standard & Package Pricing Preview (Server remains authoritative)
  const currency = selectedPackage?.currency || selectedTour?.price?.currency || "USD";
  const unitAdultPrice = isElephantTour && selectedPackage
    ? selectedPackage.sellingPrice
    : (selectedTour?.price?.amount ?? 0);
  const tiers = selectedTour?.pricingTiers ?? [];
  const childTier = tiers.find((t) => /child/i.test(t.tierName));
  const infantTier = tiers.find((t) => /infant/i.test(t.tierName));
  const unitChildPrice = isElephantTour && selectedPackage
    ? (/program 2|bathe/i.test(selectedPackage.name) ? 2500 : /program 1|feed/i.test(selectedPackage.name) ? 900 : Math.min(selectedPackage.sellingPrice, 2500))
    : childTier && childTier.price >= 0
      ? childTier.price
      : Math.round(unitAdultPrice * 0.7 * 100) / 100;
  const unitInfantPrice =
    isElephantTour ? 0 : infantTier && infantTier.price >= 0 ? infantTier.price : 0;

  const pickupSurcharge = React.useMemo(() => {
    if (!selectedPickupZone) return 0;
    if (isPrivateTransfer && selectedPickupZone.hasPrivateTransfer) {
      return Number(selectedPickupZone.privateTransferCharge ?? 1600);
    }
    const amt = Number(selectedPickupZone.surchargeAmount ?? 0);
    if (amt <= 0) return 0;
    return selectedPickupZone.surchargeUnit === "PER_PERSON"
      ? amt * (adults + children)
      : amt;
  }, [selectedPickupZone, isPrivateTransfer, adults, children]);

  const estimatedStandardPrice = React.useMemo(() => {
    if (isPackageTour && selectedPackage) {
      return Math.round((selectedPackage.sellingPrice * effectivePackageQuantity + pickupSurcharge) * 100) / 100;
    }
    return (
      Math.round(
        (adults * unitAdultPrice +
          children * unitChildPrice +
          infants * unitInfantPrice +
          pickupSurcharge) *
          100
      ) / 100
    );
  }, [
    isPackageTour,
    selectedPackage,
    effectivePackageQuantity,
    pickupSurcharge,
    adults,
    children,
    infants,
    unitAdultPrice,
    unitChildPrice,
    unitInfantPrice,
  ]);

  const parsedDiscountValue = parseFloat(discountValue) || 0;

  const discountPreview = React.useMemo(() => {
    if (!isDiscountEnabled || parsedDiscountValue <= 0 || estimatedStandardPrice <= 0) {
      return { discountAmount: 0, proposedFinalPrice: estimatedStandardPrice, isValid: false };
    }

    if (discountType === "PERCENTAGE") {
      if (parsedDiscountValue > 100) {
        return {
          discountAmount: 0,
          proposedFinalPrice: estimatedStandardPrice,
          isValid: false,
          error: "Percentage discount cannot exceed 100%",
        };
      }
      const amount = Math.round(estimatedStandardPrice * (parsedDiscountValue / 100) * 100) / 100;
      const finalPrice = Math.max(0, Math.round((estimatedStandardPrice - amount) * 100) / 100);
      return { discountAmount: amount, proposedFinalPrice: finalPrice, isValid: true };
    } else {
      if (parsedDiscountValue >= estimatedStandardPrice) {
        return {
          discountAmount: 0,
          proposedFinalPrice: estimatedStandardPrice,
          isValid: false,
          error: "Fixed discount must be less than the total retail price",
        };
      }
      const amount = Math.round(parsedDiscountValue * 100) / 100;
      const finalPrice = Math.max(0, Math.round((estimatedStandardPrice - amount) * 100) / 100);
      return { discountAmount: amount, proposedFinalPrice: finalPrice, isValid: true };
    }
  }, [isDiscountEnabled, parsedDiscountValue, estimatedStandardPrice, discountType]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!selectedTourId) {
      setErrorMsg("Please select a tour package.");
      return;
    }
    if (!travelDate) {
      setErrorMsg("Please select a travel date.");
      return;
    }
    if (adults < 1) {
      setErrorMsg("At least 1 adult guest is required.");
      return;
    }

    if (isDiscountEnabled) {
      if (parsedDiscountValue <= 0) {
        setErrorMsg("Please enter a valid discount value greater than zero.");
        return;
      }
      if (!discountPreview.isValid) {
        setErrorMsg(discountPreview.error || "Invalid discount value provided.");
        return;
      }
      if (!discountReason.trim()) {
        setErrorMsg("A business reason is mandatory when requesting a discount.");
        return;
      }
    }

    let payload: Parameters<typeof createStaffBooking>[0];
    let resolvedCustomerName = "";
    let resolvedCustomerEmail = "";
    let resolvedCustomerPhone: string | null = null;

    const discountPayload = isDiscountEnabled
      ? {
          discountType,
          discountValue: parsedDiscountValue,
          reason: discountReason.trim(),
        }
      : undefined;

    const combinedPickupLocation = (() => {
      const h = hotelName.trim();
      const r = roomNumber.trim();
      const p = pickupPoint.trim();
      if (h && r && p) return `${h}, Room ${r} (${p})`;
      if (h && r) return `${h}, Room ${r}`;
      if (h && p) return `${h} (${p})`;
      return h || p || undefined;
    })();

    const packagePayloadFields = {
      packageId: (isPackageTour || isElephantTour) && selectedPackage ? selectedPackage.id : undefined,
      packageQuantity: isJetskiTour ? packageQuantity : undefined,
      timeSlotId: selectedTimeSlot ? selectedTimeSlot.id : undefined,
      pickupZoneId: selectedPickupZone ? selectedPickupZone.id : undefined,
      departureTime: selectedTimeSlot?.departureTime || undefined,
      pickupLocation: combinedPickupLocation,
      isPrivateTransfer: selectedPickupZone?.hasPrivateTransfer ? isPrivateTransfer : undefined,
    };

    if (customerMode === "EXISTING") {
      if (!selectedCustomerId) {
        setErrorMsg("Please select an existing customer or switch to New Customer.");
        return;
      }
      const existingCust = existingCustomers.find((c) => c.id === selectedCustomerId);
      if (existingCust) {
        resolvedCustomerName = existingCust.name;
        resolvedCustomerEmail = existingCust.email;
        resolvedCustomerPhone = existingCust.phone || null;
      }
      payload = {
        customerId: selectedCustomerId,
        serviceId: selectedTourId,
        ...packagePayloadFields,
        travelDate,
        adults,
        children: isPackageTour ? 0 : children,
        infants: isPackageTour ? 0 : infants,
        notes: notes.trim() || undefined,
        discount: discountPayload,
      };
    } else {
      if (!customerName.trim() || !customerEmail.trim()) {
        setErrorMsg("Please provide the customer's full name and email address.");
        return;
      }
      resolvedCustomerName = customerName.trim();
      resolvedCustomerEmail = customerEmail.trim();
      resolvedCustomerPhone = customerPhone.trim() || null;

      payload = {
        customer: {
          name: resolvedCustomerName,
          email: resolvedCustomerEmail,
          phone: resolvedCustomerPhone,
        },
        serviceId: selectedTourId,
        ...packagePayloadFields,
        travelDate,
        adults,
        children: isPackageTour ? 0 : children,
        infants: isPackageTour ? 0 : infants,
        notes: notes.trim() || undefined,
        discount: discountPayload,
      };
    }

    try {
      const res = await createStaffBooking(payload).unwrap();
      const booking = res.data;

      if (!booking?.id) {
        throw new Error("Missing booking confirmation from server.");
      }

      const guestSummaryText = `${adults} Adults${
        children > 0 ? `, ${children} Children` : ""
      }${infants > 0 ? `, ${infants} Infants` : ""}`;

      const summary: StaffBookingSuccessSummary = {
        bookingId: booking.id,
        reference: booking.id,
        customerName: booking.customer?.name || resolvedCustomerName,
        customerEmail: booking.customer?.email || resolvedCustomerEmail,
        customerPhone: booking.customer?.phone ?? resolvedCustomerPhone,
        tourName: booking.service?.name || selectedTour?.title || "Tour Experience",
        travelDate,
        guestSummary: guestSummaryText,
        finalPrice: booking.finalPrice,
        currency: booking.currency || currency,
        status: booking.status || "CONFIRMED",
        paymentStatus: booking.paymentStatus || "UNPAID",
        requiresApproval: false,
        requestedDiscountAmount: isDiscountEnabled ? discountPreview.discountAmount : undefined,
        proposedFinalPrice: isDiscountEnabled ? discountPreview.proposedFinalPrice : undefined,
      };

      setCreatedSummary(summary);

      if (onSuccess) {
        onSuccess(booking.id);
      }
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      setErrorMsg(
        errorObj?.data?.message ||
          errorObj?.message ||
          "Failed to create staff booking. Please verify inputs and try again."
      );
    }
  };

  const handleGeneratePaymentLink = async () => {
    if (!createdSummary?.bookingId) return;
    setPaymentLinkError(null);

    try {
      const res = await generateStaffPaymentLink({
        bookingId: createdSummary.bookingId,
      }).unwrap();

      if (res.data?.paymentUrl) {
        setGeneratedPaymentUrl(res.data.paymentUrl);
        setPaymentExpiry(res.data.expiresAt);
      }
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string }; message?: string };
      setPaymentLinkError(
        errorObj?.data?.message ||
          errorObj?.message ||
          "Failed to generate payment link. Please check permissions or booking status."
      );
    }
  };

  const isBusy = isCreatingBooking || isGeneratingPaymentLink;

  // ── SUCCESS CONFIRMATION STATE ─────────────────────────────────────────
  if (createdSummary) {
    const isAwaitingApproval = createdSummary.requiresApproval || createdSummary.status === "AWAITING_APPROVAL";

    return (
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        title={isAwaitingApproval ? "Booking Submitted for Admin Approval" : "Staff Booking Created"}
        description={`Reference: ${createdSummary.bookingId.slice(0, 8)}...`}
        size="lg"
      >
        <div className="space-y-5 pt-1" data-testid="staff-booking-created-success">
          {/* Header Banner */}
          {isAwaitingApproval ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <Tag className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-outfit text-base font-bold text-[#18282A]">
                  Awaiting Admin Approval
                </h3>
                <p className="text-xs text-[#5C6C6E] mt-0.5 leading-relaxed">
                  This direct booking includes an optional discount request. An administrator must review and approve the booking request before a payment link can be generated.
                </p>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <h3 className="font-outfit text-base font-bold text-[#18282A]">
                  Booking Confirmed &amp; Saved
                </h3>
                <p className="text-xs text-[#5C6C6E] mt-0.5 leading-relaxed">
                  The tour reservation has been persisted at standard retail rates. You can now generate a secure customer payment link to send directly to the traveler.
                </p>
              </div>
            </div>
          )}

          {/* Structured Booking Summary Details */}
          <div className="rounded-2xl border border-[#E5EAED] bg-[#F8FAFB] p-4 text-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-[#E5EAED]">
              <div>
                <span className="text-[11px] text-[#74818A] block">Tour Experience</span>
                <span className="font-semibold text-[#18282A] text-sm line-clamp-1">
                  {createdSummary.tourName}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#74818A] block">Customer / Traveler</span>
                <span className="font-semibold text-[#18282A] text-sm">
                  {createdSummary.customerName}
                </span>
                <span className="text-[11px] text-[#74818A] block">
                  {createdSummary.customerEmail}
                  {createdSummary.customerPhone ? ` • ${createdSummary.customerPhone}` : ""}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <span className="text-[11px] text-[#74818A] block">Travel Date</span>
                <span className="font-semibold text-[#18282A]">
                  {formatDate(createdSummary.travelDate)}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#74818A] block">Guests</span>
                <span className="font-semibold text-[#18282A]">
                  {createdSummary.guestSummary}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#74818A] block">Booking Status</span>
                <span
                  className={`inline-block font-semibold rounded-md px-2 py-0.5 text-[10px] ${
                    isAwaitingApproval
                      ? "bg-amber-100 text-amber-800"
                      : "bg-sky-100 text-sky-800"
                  }`}
                >
                  {isAwaitingApproval ? "AWAITING_APPROVAL" : createdSummary.status}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-[#74818A] block">
                  {isAwaitingApproval ? "Standard Price" : "Calculated Price"}
                </span>
                <span className="font-bold text-sm text-[#176779]">
                  {formatCurrency(createdSummary.finalPrice, createdSummary.currency)}
                </span>
                {isAwaitingApproval && createdSummary.proposedFinalPrice !== undefined && (
                  <span className="text-[11px] text-emerald-700 block mt-0.5 font-semibold">
                    Proposed: {formatCurrency(createdSummary.proposedFinalPrice, createdSummary.currency)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Payment Link Section (Disabled/Locked when awaiting approval) */}
          {isAwaitingApproval ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <Tag className="h-4 w-4 text-amber-700" />
                <span>Payment Link Generation Locked</span>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed max-w-md mx-auto">
                Payment links cannot be generated while this booking is awaiting Admin discount approval. Once approved, you can generate and share the payment link with the customer.
              </p>
            </div>
          ) : generatedPaymentUrl ? (
            <div className="rounded-2xl border border-[#176779]/30 bg-[#F0F7F8] p-4 text-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-[#176779]">
                  <LinkIcon className="h-4 w-4" />
                  <span>Customer Payment Link</span>
                </div>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium">
                  Active
                </span>
              </div>
              <p className="text-[11px] text-[#465D61]">
                Share this secure link with the customer to complete payment online.
                {paymentExpiry && ` Valid until ${formatDate(paymentExpiry)}.`}
              </p>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={generatedPaymentUrl}
                  className="text-xs bg-white border-[#E5EAED] text-[#18282A] font-mono h-8"
                  data-testid="staff-payment-url-input"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedPaymentUrl);
                    setIsCopied(true);
                    setTimeout(() => setIsCopied(false), 2000);
                  }}
                  className="h-8 px-2.5 bg-white text-xs font-medium text-[#18282A] border-[#E5EAED] hover:bg-[#F8FAFB] shrink-0"
                  data-testid="staff-copy-link-btn"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 mr-1" />
                      <span className="text-emerald-600">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 mr-1" />
                      <span>Copy</span>
                    </>
                  )}
                </Button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `Hello ${createdSummary.customerName}, here is your secure booking payment link for ${createdSummary.tourName}: ${generatedPaymentUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center h-8 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-medium shrink-0"
                  data-testid="staff-share-whatsapp-btn"
                >
                  <Share2 className="h-3.5 w-3.5 mr-1" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center space-y-2">
              <p className="text-xs text-[#64748B]">
                This booking is unpaid. Generate a secure payment link for the customer.
              </p>
              {paymentLinkError && (
                <div className="text-xs text-rose-600 font-medium">
                  {paymentLinkError}
                </div>
              )}
              <Button
                type="button"
                size="sm"
                onClick={handleGeneratePaymentLink}
                disabled={isGeneratingPaymentLink}
                className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664] cursor-pointer inline-flex items-center gap-1.5"
                data-testid="staff-generate-payment-link-btn"
              >
                {isGeneratingPaymentLink ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Generating Link...</span>
                  </>
                ) : (
                  <>
                    <LinkIcon className="h-3.5 w-3.5" />
                    <span>Generate Payment Link</span>
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Action Footer */}
          <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-2 border-t border-[#E5EAED]">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (onViewBookingDetails) {
                  onViewBookingDetails(createdSummary.bookingId);
                }
                onClose();
              }}
              className="w-full sm:w-auto text-xs font-semibold text-[#18282A] border-[#E5EAED] cursor-pointer"
              data-testid="staff-success-view-details-btn"
            >
              <Eye className="mr-1.5 h-3.5 w-3.5" />
              <span>View Booking Details</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onClose}
              className="w-full sm:w-auto bg-[#18282A] text-xs font-semibold text-white hover:bg-[#25393B] cursor-pointer"
              data-testid="staff-success-done-btn"
            >
              Done
            </Button>
          </div>
        </div>
      </Dialog>
    );
  }

  // ── ACTIVE BOOKING FORM STATE ──────────────────────────────────────────
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Create Staff Direct Booking"
      description="Create a tour reservation for a customer using standard pricing."
      size="lg"
    >
      <form
        onSubmit={handleBookingSubmit}
        className="space-y-5 pt-1"
        data-testid="create-staff-booking-dialog"
      >
        {/* 1. Customer Selection / Creation */}
        <div className="rounded-2xl border border-[#E5EAED] bg-[#F8FAFB] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#18282A]">
              <UserPlus className="h-4 w-4 text-[#176779]" />
              <span>1. Customer / Lead Traveler</span>
            </div>
            {existingCustomers.length > 0 && (
              <div className="flex items-center gap-1 rounded-lg border border-[#E5EAED] bg-white p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setCustomerMode("NEW")}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    customerMode === "NEW"
                      ? "bg-[#176779] text-white"
                      : "text-[#74818A] hover:text-[#18282A]"
                  }`}
                  data-testid="staff-customer-mode-new"
                >
                  New Guest
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomerMode("EXISTING");
                    if (!selectedCustomerId && existingCustomers[0]) {
                      setSelectedCustomerId(existingCustomers[0].id);
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    customerMode === "EXISTING"
                      ? "bg-[#176779] text-white"
                      : "text-[#74818A] hover:text-[#18282A]"
                  }`}
                  data-testid="staff-customer-mode-existing"
                >
                  Existing Customer ({existingCustomers.length})
                </button>
              </div>
            )}
          </div>

          {customerMode === "EXISTING" && (
            <div>
              <label
                htmlFor="staff-existing-customer"
                className="block text-xs font-semibold text-[#18282A] mb-1"
              >
                Select Existing Customer
              </label>
              <CreatableSelect
                id="staff-existing-customer"
                value={selectedCustomerId}
                options={customerOptions}
                onChange={(val) => setSelectedCustomerId(val)}
                creatable={false}
                isLoading={isCustomersLoading}
                errorMessage={customersErrorMessage}
                placeholder="Select an existing customer"
                searchPlaceholder="Search customers by name or email..."
                emptyMessage="No matching customers found."
                triggerClassName="h-9 rounded-xl text-xs"
                data-testid="staff-existing-customer-select"
              />
            </div>
          )}

          {customerMode === "NEW" && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="staff-cust-name"
                  className="block text-[11px] font-semibold text-[#18282A] mb-1"
                >
                  Customer Full Name *
                </label>
                <Input
                  id="staff-cust-name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Sarah Jenkins"
                  className="h-9 text-xs bg-white border-[#E5EAED] rounded-xl"
                  data-testid="staff-booking-customer-name"
                />
              </div>
              <div>
                <label
                  htmlFor="staff-cust-email"
                  className="block text-[11px] font-semibold text-[#18282A] mb-1"
                >
                  Customer Email *
                </label>
                <Input
                  id="staff-cust-email"
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="sarah@example.com"
                  className="h-9 text-xs bg-white border-[#E5EAED] rounded-xl"
                  data-testid="staff-booking-customer-email"
                />
              </div>
              <div>
                <label
                  htmlFor="staff-cust-phone"
                  className="block text-[11px] font-semibold text-[#18282A] mb-1"
                >
                  Phone / WhatsApp
                </label>
                <Input
                  id="staff-cust-phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="+66 81 234 5678"
                  className="h-9 text-xs bg-white border-[#E5EAED] rounded-xl"
                  data-testid="staff-booking-customer-phone"
                />
              </div>
            </div>
          )}
        </div>

        {/* 2. Tour Package, Travel Date & Guests */}
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#18282A]">
            <Compass className="h-4 w-4 text-[#176779]" />
            <span>2. Tour Package &amp; Guest Manifest</span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="staff-tour-select"
                className="block text-[11px] font-semibold text-[#18282A] mb-1"
              >
                Select Published Tour *
              </label>
              <CreatableSelect
                id="staff-tour-select"
                value={selectedTourId}
                options={tourOptions}
                onChange={(val) => setSelectedTourId(val)}
                creatable={false}
                isLoading={isToursLoading}
                errorMessage={toursErrorMessage}
                placeholder="Select a tour package"
                searchPlaceholder="Search tours by name..."
                emptyMessage="No tours available."
                triggerClassName="h-9 rounded-xl text-xs"
                data-testid="staff-booking-tour-select"
              />
            </div>

            <div>
              <label
                htmlFor="staff-travel-date"
                className="block text-[11px] font-semibold text-[#18282A] mb-1"
              >
                Travel Date *
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#74818A]" />
                <Input
                  id="staff-travel-date"
                  type="date"
                  min={tomorrow}
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="h-9 pl-9 text-xs border-[#E5EAED] rounded-xl"
                  data-testid="staff-booking-date-input"
                />
              </div>
            </div>
          </div>

          {/* Dynamic Package / Program / Jet Ski Model Selection */}
          {(isPackageTour || isElephantTour) &&
            selectedTour?.packages &&
            selectedTour.packages.length > 0 && (
              <div className="space-y-2 pt-1" data-testid="staff-booking-package-section">
                <label className="block text-[11px] font-semibold text-[#18282A]">
                  {isJetskiTour
                    ? "Jet Ski Model & Safari Package *"
                    : isElephantTour
                      ? "Select Elephant Program *"
                      : "Select Boat / Package *"}
                </label>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {selectedTour.packages.map((pkg) => {
                    const isSelected = selectedPackage?.id === pkg.id;
                    return (
                      <button
                        key={pkg.id}
                        type="button"
                        onClick={() => setSelectedPackageId(pkg.id)}
                        className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                          isSelected
                            ? "border-[#176779] bg-[#E8F8F5]/40 ring-1 ring-[#176779]"
                            : "border-[#E5EAED] bg-white hover:border-slate-300"
                        }`}
                        data-testid={`staff-package-option-${pkg.id}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-bold text-[#18282A]">{pkg.name}</span>
                          <span className="text-xs font-bold text-[#176779] whitespace-nowrap">
                            {formatCurrency(pkg.sellingPrice, pkg.currency || currency)}
                          </span>
                        </div>
                        <span className="mt-0.5 block text-[10px] text-[#74818A]">
                          {pkg.durationMinutes} min • Max {pkg.maxCapacity}{" "}
                          {isJetskiTour ? "Riders / Ski" : "Pax"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Jet Ski Quantity (Jet Ski tours ONLY) + Package Passenger/Rider Counter */}
          {isPackageTour ? (
            <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
              {isJetskiTour && (
                <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-2.5 flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-semibold text-[#18282A] block">
                      Number of Jet Skis
                    </span>
                    <span className="text-[10px] text-[#74818A]">
                      {selectedPackage
                        ? `${formatCurrency(selectedPackage.sellingPrice, currency)} / ski`
                        : "Per vehicle"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPackageQuantity((q) => Math.max(1, q - 1))}
                      disabled={packageQuantity <= 1}
                      className="h-7 w-7 rounded border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                      data-testid="staff-jetski-qty-decrement"
                    >
                      -
                    </button>
                    <span
                      className="text-xs font-bold text-[#18282A] min-w-[20px] text-center"
                      data-testid="staff-jetski-qty-count"
                    >
                      {packageQuantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPackageQuantity((q) => Math.min(20, q + 1))}
                      disabled={packageQuantity >= 20}
                      className="h-7 w-7 rounded border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                      data-testid="staff-jetski-qty-increment"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-2.5 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-[#18282A] block">
                    {isJetskiTour ? "Number of Riders" : "Number of Passengers"}
                  </span>
                  <span className="text-[10px] text-[#74818A]">
                    Max {maxPax} {isJetskiTour ? `across ${packageQuantity} ski(s)` : "passengers"}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.max(minPax, a - 1))}
                    disabled={adults <= minPax}
                    className="h-7 w-7 rounded border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                    data-testid="staff-package-pax-decrement"
                  >
                    -
                  </button>
                  <span
                    className="text-xs font-bold text-[#18282A] min-w-[20px] text-center"
                    data-testid="staff-booking-adults-count"
                  >
                    {adults}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.min(maxPax, a + 1))}
                    disabled={adults >= maxPax}
                    className="h-7 w-7 rounded border border-[#E5EAED] bg-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                    data-testid="staff-package-pax-increment"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Standard & Sirey Elephants Passenger Counters */
            <div className="grid grid-cols-3 gap-3 pt-1">
              <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-2.5 text-center">
                <span className="text-[11px] font-semibold text-[#74818A] block">
                  Adults (12+)
                </span>
                <span className="text-[11px] text-[#176779] font-bold block mb-1.5">
                  {formatCurrency(unitAdultPrice, currency)}
                </span>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.max(1, a - 1))}
                    className="h-6 w-6 rounded border border-[#E5EAED] bg-white font-bold text-xs cursor-pointer"
                  >
                    -
                  </button>
                  <span
                    className="text-xs font-bold text-[#18282A] min-w-[18px]"
                    data-testid="staff-booking-adults-count"
                  >
                    {adults}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAdults((a) => a + 1)}
                    className="h-6 w-6 rounded border border-[#E5EAED] bg-white font-bold text-xs cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-2.5 text-center">
                <span className="text-[11px] font-semibold text-[#74818A] block">
                  Children (4-11)
                </span>
                <span className="text-[11px] text-[#176779] font-bold block mb-1.5">
                  {formatCurrency(unitChildPrice, currency)}
                </span>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    className="h-6 w-6 rounded border border-[#E5EAED] bg-white font-bold text-xs cursor-pointer"
                  >
                    -
                  </button>
                  <span
                    className="text-xs font-bold text-[#18282A] min-w-[18px]"
                    data-testid="staff-booking-children-count"
                  >
                    {children}
                  </span>
                  <button
                    type="button"
                    onClick={() => setChildren((c) => c + 1)}
                    className="h-6 w-6 rounded border border-[#E5EAED] bg-white font-bold text-xs cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-2.5 text-center">
                <span className="text-[11px] font-semibold text-[#74818A] block">
                  Infants (0-3)
                </span>
                <span className="text-[11px] text-[#0E7A67] font-bold block mb-1.5">
                  {unitInfantPrice === 0 ? "Free" : formatCurrency(unitInfantPrice, currency)}
                </span>
                <div className="flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setInfants((i) => Math.max(0, i - 1))}
                    className="h-6 w-6 rounded border border-[#E5EAED] bg-white font-bold text-xs cursor-pointer"
                  >
                    -
                  </button>
                  <span
                    className="text-xs font-bold text-[#18282A] min-w-[18px]"
                    data-testid="staff-booking-infants-count"
                  >
                    {infants}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInfants((i) => i + 1)}
                    className="h-6 w-6 rounded border border-[#E5EAED] bg-white font-bold text-xs cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Departure Session & Pickup Zone / Hotel Details (when configured or package tour) */}
          {((selectedTour?.timeSlots && selectedTour.timeSlots.length > 0) ||
            (selectedTour?.pickupZones && selectedTour.pickupZones.length > 0) ||
            isPackageTour ||
            isElephantTour) && (
            <div className="space-y-3 border-t border-[#EEF2F3] pt-3">
              {selectedTour?.timeSlots && selectedTour.timeSlots.length > 0 && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#18282A] mb-1">
                    Departure Session
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {selectedTour.timeSlots.map((slot) => (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setSelectedTimeSlotId(slot.id)}
                        className={`rounded-lg border px-2.5 py-2 text-left text-xs transition-all cursor-pointer ${
                          selectedTimeSlot?.id === slot.id
                            ? "border-[#176779] bg-[#E8F8F5]/40 font-semibold text-[#176779]"
                            : "border-[#E5EAED] bg-white text-[#18282A]"
                        }`}
                      >
                        <span>{slot.name}</span>
                        <span className="ml-1.5 font-mono text-[11px] opacity-80">
                          {slot.departureTime}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {selectedTour?.pickupZones && selectedTour.pickupZones.length > 0 && (
                <div className="space-y-2">
                  <label className="block text-[11px] font-semibold text-[#18282A]">
                    Pickup Area / Zone
                  </label>
                  <CustomSelect<string>
                    value={selectedPickupZoneId}
                    onChange={(val) => setSelectedPickupZoneId(val)}
                    options={selectedTour.pickupZones.map((z) => ({
                      value: z.id,
                      label:
                        z.surchargeAmount === 0
                          ? `${z.zoneName} (Free Pickup)`
                          : `${z.zoneName} (+${formatCurrency(z.surchargeAmount, z.currency || currency)})`,
                    }))}
                    searchable={true}
                    placeholder="Select pickup zone"
                  />
                  {selectedPickupZone?.hasPrivateTransfer && (
                    <div className="flex items-center gap-2 pt-1">
                      <Checkbox
                        id="staff-private-transfer"
                        checked={isPrivateTransfer}
                        onCheckedChange={(checked) => setIsPrivateTransfer(Boolean(checked))}
                      />
                      <label
                        htmlFor="staff-private-transfer"
                        className="text-xs font-medium text-[#18282A] cursor-pointer"
                      >
                        Upgrade to Private Car Transfer (+
                        {formatCurrency(selectedPickupZone.privateTransferCharge ?? 1600, currency)})
                      </label>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-[#18282A] mb-1">
                    Hotel Name
                  </label>
                  <Input
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    placeholder="e.g. Grand Mercure Patong"
                    className="h-9 text-xs bg-white border-[#E5EAED] rounded-xl"
                    data-testid="staff-booking-hotel-name"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[#18282A] mb-1">
                    Room Number
                  </label>
                  <Input
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="e.g. 402"
                    className="h-9 text-xs bg-white border-[#E5EAED] rounded-xl"
                    data-testid="staff-booking-room-number"
                  />
                </div>
              </div>

              {!(selectedTour?.pickupZones && selectedTour.pickupZones.length > 0) && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#18282A] mb-1">
                    Pickup Point / Location
                  </label>
                  <Input
                    value={pickupPoint}
                    onChange={(e) => setPickupPoint(e.target.value)}
                    placeholder="e.g. Main Lobby or nearest meeting point"
                    className="h-9 text-xs bg-white border-[#E5EAED] rounded-xl"
                    data-testid="staff-booking-pickup-point"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Standard Pricing Preview & Operational Notes */}
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#18282A]">
              {isJetskiTour
                ? "3. Jet Ski Vehicle Pricing Preview"
                : isPackageTour
                  ? "3. Package Pricing Preview"
                  : isElephantTour
                    ? "3. Elephant Program Pricing Preview"
                    : "3. Standard Pricing Preview"}
            </span>
            <span className="text-[11px] text-[#74818A]">
              Server calculates final price
            </span>
          </div>

          <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3 flex items-center justify-between">
            <div>
              <span className="text-[11px] text-[#74818A] block">
                Estimated Total (Standard Rates)
              </span>
              <span
                className="font-outfit text-base font-bold text-[#176779] block mt-0.5"
                data-testid="staff-booking-estimated-price"
              >
                {formatCurrency(estimatedStandardPrice, currency)}
              </span>
            </div>
            <div className="text-right text-[11px] text-[#74818A]">
              <span>Direct Booking</span>
              <span className="block text-[10px] text-emerald-700 font-medium">No Commission Applied</span>
            </div>
          </div>

          <div>
            <label
              htmlFor="staff-booking-notes"
              className="block text-[11px] font-semibold text-[#18282A] mb-1"
            >
              Operational Notes (Optional)
            </label>
            <Input
              id="staff-booking-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Hotel pickup details, special customer requests..."
              className="h-9 text-xs border-[#E5EAED] rounded-xl"
              data-testid="staff-booking-notes-input"
            />
          </div>
        </div>

        {/* 4. Optional Discount Section */}
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="enable-discount-toggle"
                checked={isDiscountEnabled}
                onChange={(e) => setIsDiscountEnabled(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-[#176779] focus:ring-[#176779] cursor-pointer"
                data-testid="enable-discount-toggle"
              />
              <label
                htmlFor="enable-discount-toggle"
                className="text-xs font-bold uppercase tracking-wider text-[#18282A] cursor-pointer"
              >
                4. Optional Discount Request
              </label>
            </div>
            <span className="text-[11px] text-[#74818A]">
              Requires Admin Approval
            </span>
          </div>

          {isDiscountEnabled && (
            <div className="space-y-3 pt-1 border-t border-[#F0F3F4]">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Discount Type */}
                <div>
                  <label className="block text-[11px] font-semibold text-[#18282A] mb-1">
                    Discount Type
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDiscountType("PERCENTAGE")}
                      className={`h-9 rounded-xl border text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        discountType === "PERCENTAGE"
                          ? "border-[#176779] bg-[#E8F8F5] text-[#176779] font-bold"
                          : "border-[#E5EAED] bg-white text-[#556972] hover:bg-[#F8FAFB]"
                      }`}
                      data-testid="discount-type-percentage"
                    >
                      <span>Percentage (%)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType("FIXED_AMOUNT")}
                      className={`h-9 rounded-xl border text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                        discountType === "FIXED_AMOUNT"
                          ? "border-[#176779] bg-[#E8F8F5] text-[#176779] font-bold"
                          : "border-[#E5EAED] bg-white text-[#556972] hover:bg-[#F8FAFB]"
                      }`}
                      data-testid="discount-type-fixed"
                    >
                      <span>Fixed Amount</span>
                    </button>
                  </div>
                </div>

                {/* Discount Value */}
                <div>
                  <label
                    htmlFor="staff-discount-value-input"
                    className="block text-[11px] font-semibold text-[#18282A] mb-1"
                  >
                    Discount Value {discountType === "PERCENTAGE" ? "(%)" : `(${currency})`}
                  </label>
                  <Input
                    id="staff-discount-value-input"
                    type="number"
                    min="0.01"
                    step="0.01"
                    max={discountType === "PERCENTAGE" ? "100" : undefined}
                    placeholder={discountType === "PERCENTAGE" ? "e.g. 10" : "e.g. 500"}
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    className="h-9 text-xs border-[#E5EAED] rounded-xl"
                    data-testid="staff-discount-value-input"
                  />
                </div>
              </div>

              {/* Discount Reason */}
              <div>
                <label
                  htmlFor="staff-discount-reason-input"
                  className="block text-[11px] font-semibold text-[#18282A] mb-1"
                >
                  Discount Reason <span className="text-rose-500">* Mandatory</span>
                </label>
                <Input
                  id="staff-discount-reason-input"
                  value={discountReason}
                  onChange={(e) => setDiscountReason(e.target.value)}
                  placeholder="e.g. VIP returning customer, seasonal family promotion..."
                  className="h-9 text-xs border-[#E5EAED] rounded-xl"
                  data-testid="staff-discount-reason-input"
                />
              </div>

              {/* Discount Calculations Preview Card */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-900 font-medium">Standard Retail Price:</span>
                  <span className="font-semibold text-[#18282A]">
                    {formatCurrency(estimatedStandardPrice, currency)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-amber-900 font-medium">Requested Discount:</span>
                  <span className="font-semibold text-rose-600">
                    -{formatCurrency(discountPreview.discountAmount, currency)}
                    {discountType === "PERCENTAGE" && parsedDiscountValue > 0 && ` (${parsedDiscountValue}%)`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1 border-t border-amber-200/80 font-bold">
                  <span className="text-amber-950">Proposed Final Price:</span>
                  <span className="text-emerald-700 text-sm" data-testid="proposed-final-price-preview">
                    {formatCurrency(discountPreview.proposedFinalPrice, currency)}
                  </span>
                </div>
                {discountPreview.error && (
                  <p className="text-[11px] text-rose-600 font-medium pt-1">
                    {discountPreview.error}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
            data-testid="staff-booking-create-error"
          >
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E5EAED]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            disabled={isBusy}
            className="text-xs font-medium cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isBusy || isToursLoading}
            className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664] cursor-pointer inline-flex items-center gap-1.5"
            data-testid="staff-booking-submit-btn"
          >
            {isBusy ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Creating Booking...</span>
              </>
            ) : (
              <>
                <span>Create Booking</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
