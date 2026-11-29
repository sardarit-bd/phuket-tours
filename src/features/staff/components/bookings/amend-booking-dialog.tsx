"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SingleDatePicker } from "@/components/ui/single-date-picker";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";
import {
  useAmendStaffBookingMutation,
  useGetAdminServiceByIdQuery,
  useGenerateStaffPaymentLinkMutation,
} from "@/features/admin/api/admin-api";
import type {
  StaffBookingRecord,
  OperationalBookingRecord,
} from "@/features/admin/types/admin-bookings";
import {
  User,
  Calendar,
  DollarSign,
  AlertCircle,
  Loader2,
  Save,
  Minus,
  Plus,
  Ship,
  Clock,
  MapPin,
  CheckCircle2,
  HelpCircle,
  Car,
  Link as LinkIcon,
  Copy,
  Check,
  Share2,
} from "lucide-react";
import { parseStaffNotes } from "./staff-booking-details-dialog";
import { formatReportMoney } from "@/features/admin/utils/format";

export interface AmendBookingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  booking: StaffBookingRecord | OperationalBookingRecord | null;
  onSuccess?: () => void;
}

interface PassengerCounterProps {
  label: string;
  sublabel?: string;
  value: number;
  min: number;
  max?: number;
  onChange: (value: number) => void;
  testIdPrefix: string;
}

function PassengerCounter({
  label,
  sublabel,
  value,
  min,
  max = 50,
  onChange,
  testIdPrefix,
}: PassengerCounterProps) {
  const handleDecrement = () => {
    if (value > min) {
      onChange(value - 1);
    }
  };

  const handleIncrement = () => {
    if (max === undefined || value < max) {
      onChange(value + 1);
    }
  };

  return (
    <div className="rounded-xl border border-[#EEF2F3] bg-[#F8FAFB] p-3 flex flex-col justify-between">
      <div className="mb-2 text-center">
        <span className="text-[11px] font-semibold text-[#18282A] block">{label}</span>
        {sublabel && <span className="text-[10px] text-[#74818A] block">{sublabel}</span>}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={handleDecrement}
          disabled={value <= min}
          aria-label={`Decrease ${label}`}
          className="h-8 w-8 rounded-lg border border-[#CCD7DC] bg-white text-[#18282A] flex items-center justify-center hover:bg-[#F0F4F6] disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
          data-testid={`${testIdPrefix}-decrement`}
        >
          <Minus className="h-3.5 w-3.5" />
        </button>

        <span
          className="text-sm font-bold text-[#18282A] min-w-[24px] text-center"
          data-testid={`${testIdPrefix}-count`}
        >
          {value}
        </span>

        <button
          type="button"
          onClick={handleIncrement}
          disabled={max !== undefined && value >= max}
          aria-label={`Increase ${label}`}
          className="h-8 w-8 rounded-lg border border-[#CCD7DC] bg-white text-[#18282A] flex items-center justify-center hover:bg-[#F0F4F6] disabled:opacity-40 disabled:hover:bg-white disabled:cursor-not-allowed transition-colors cursor-pointer"
          data-testid={`${testIdPrefix}-increment`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

const DISCOUNT_TYPE_OPTIONS: SelectOption<"PERCENTAGE" | "FIXED_AMOUNT">[] = [
  { value: "PERCENTAGE", label: "Percentage (%)" },
  { value: "FIXED_AMOUNT", label: "Fixed Amount" },
];

function parseHotelAndRoom(raw?: string | null): { hotelName: string; roomNumber: string } {
  const trimmed = (raw || "").trim();
  if (!trimmed) return { hotelName: "", roomNumber: "" };
  const parenMatch = trimmed.match(/^(.*?)\s*\((?:Room\s*#?\s*)([^)]+)\)$/i);
  if (parenMatch) {
    return { hotelName: parenMatch[1].trim(), roomNumber: parenMatch[2].trim() };
  }
  const commaMatch = trimmed.match(/^(.*?),\s*Room\s*#?\s*(.+)$/i);
  if (commaMatch) {
    return { hotelName: commaMatch[1].trim(), roomNumber: commaMatch[2].trim() };
  }
  return { hotelName: trimmed, roomNumber: "" };
}

export function AmendBookingDialog({
  isOpen,
  onClose,
  booking,
  onSuccess,
}: AmendBookingDialogProps) {
  const [amendBooking, { isLoading }] = useAmendStaffBookingMutation();
  const [generatePaymentLink, { isLoading: isGeneratingLink }] = useGenerateStaffPaymentLinkMutation();

  // Fetch full service details (packages, timeSlots, pickupZones)
  const serviceId = booking?.service?.id || "";
  const { data: serviceDetailResponse, isLoading: isLoadingService } =
    useGetAdminServiceByIdQuery(serviceId, {
      skip: !isOpen || !serviceId,
    });

  const fullService = (serviceDetailResponse as any)?.data || (serviceDetailResponse as any) || null;

  const [customerName, setCustomerName] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");

  const [travelDate, setTravelDate] = React.useState("");
  const [adults, setAdults] = React.useState(1);
  const [children, setChildren] = React.useState(0);
  const [infants, setInfants] = React.useState(0);
  const [packageQuantity, setPackageQuantity] = React.useState(1);
  const [hotelName, setHotelName] = React.useState("");
  const [roomNumber, setRoomNumber] = React.useState("");
  const [departureTime, setDepartureTime] = React.useState("");
  const [specialNotes, setSpecialNotes] = React.useState("");

  // Service-specific selection
  const [selectedPackageId, setSelectedPackageId] = React.useState<string>("");
  const [selectedTimeSlotId, setSelectedTimeSlotId] = React.useState<string>("");
  const [selectedPickupZoneId, setSelectedPickupZoneId] = React.useState<string>("");
  const [isPrivateTransfer, setIsPrivateTransfer] = React.useState<boolean>(false);

  // Discount states
  const [applyDiscount, setApplyDiscount] = React.useState(false);
  const [discountType, setDiscountType] = React.useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = React.useState("");
  const [discountReason, setDiscountReason] = React.useState("");

  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [generalError, setGeneralError] = React.useState<string | null>(null);

  // Post-amendment success & incremental payment link state
  const [amendSuccessData, setAmendSuccessData] = React.useState<{
    bookingId: string;
    newTotal: number;
    previouslyPaid: number;
    additionalDue: number;
    currency: string;
  } | null>(null);
  const [generatedPaymentUrl, setGeneratedPaymentUrl] = React.useState<string | null>(null);
  const [paymentExpiry, setPaymentExpiry] = React.useState<string | null>(null);
  const [paymentLinkError, setPaymentLinkError] = React.useState<string | null>(null);
  const [isCopied, setIsCopied] = React.useState(false);

  // Parse departure from notes if available
  const extractDeparture = (notes?: string | null): string => {
    if (!notes) return "";
    const match = notes.match(/Departure:\s*([^|]+)/i);
    return match ? match[1].trim() : "";
  };

  React.useEffect(() => {
    if (booking && isOpen) {
      const parsed = parseStaffNotes(booking.notes);

      setCustomerName(booking.customer?.name || parsed.contact.name || "");
      setCustomerEmail(booking.customer?.email || parsed.contact.email || "");
      setCustomerPhone(booking.customer?.phone || parsed.contact.phone || "");

      let resolvedDate = "";
      if (booking.availability?.date) {
        resolvedDate = new Date(booking.availability.date).toISOString().split("T")[0];
      } else if (parsed.travelDate) {
        resolvedDate = parsed.travelDate;
      }

      setTravelDate(resolvedDate);
      setAdults(Math.max(1, parsed.guests.adults));
      setChildren(Math.max(0, parsed.guests.children));
      setInfants(Math.max(0, parsed.guests.infants));

      const savedQty = Math.max(
        1,
        Math.min(20, Math.floor(Number((booking as any).packageQuantity ?? 1)) || 1)
      );
      setPackageQuantity(savedQty);

      const rawPickup = parsed.pickupLocation || (booking as any).pickupLocation || "";
      const { hotelName: parsedHotel, roomNumber: parsedRoom } = parseHotelAndRoom(rawPickup);
      setHotelName(parsedHotel);
      setRoomNumber(parsedRoom);

      setDepartureTime((booking as any).departureTime || extractDeparture(booking.notes));
      setSpecialNotes(parsed.specialRequests || "");

      setSelectedPackageId((booking as any).packageId || "");
      setSelectedTimeSlotId((booking as any).timeSlotId || "");
      setSelectedPickupZoneId((booking as any).pickupZoneId || "");
      setIsPrivateTransfer(Boolean((booking as any).isPrivateTransfer));

      // Reset discount
      setApplyDiscount(false);
      setDiscountType("PERCENTAGE");
      setDiscountValue("");
      setDiscountReason("");

      setErrors({});
      setGeneralError(null);
      setAmendSuccessData(null);
      setGeneratedPaymentUrl(null);
      setPaymentExpiry(null);
      setPaymentLinkError(null);
      setIsCopied(false);
    }
  }, [booking, isOpen]);

  // Available options from loaded full service
  const packages = (fullService?.packages || []) as Array<{
    id: string;
    name: string;
    sellingPrice: number;
    duration?: string;
    boatType?: string;
    minPax?: number;
    maxCapacity?: number;
    isActive?: boolean;
  }>;

  const timeSlots = (fullService?.timeSlots || []) as Array<{
    id: string;
    name: string;
    departureTime: string;
    sessionType?: string;
    isActive?: boolean;
  }>;

  const pickupZones = (fullService?.pickupZones || []) as Array<{
    id: string;
    zoneName: string;
    surchargeAmount: number;
    surchargeUnit?: string;
    hasPrivateTransfer?: boolean;
    privateTransferCharge?: number;
    isActive?: boolean;
  }>;

  // Package-specific tour type classification
  const serviceName = fullService?.name || booking?.service?.name || "";
  const serviceMeta = (fullService as any)?.metadata || {};
  const editorType = String(serviceMeta.editorType || "").toUpperCase();

  const isSireyElephants = Boolean(
    editorType === "SIREY_ELEPHANTS" ||
      (fullService?.pricingType === "PER_PERSON" && packages.length > 0) ||
      /elephant/i.test(serviceName)
  );

  const isAtvTour = Boolean(
    !isSireyElephants && (editorType === "ATV" || /\batv\b/i.test(serviceName))
  );
  const isBuggyTour = Boolean(
    !isSireyElephants && (editorType === "BUGGY" || /\bbuggy\b/i.test(serviceName))
  );
  const isJetskiTour = Boolean(
    !isSireyElephants &&
      (editorType === "JETSKI" ||
        editorType === "ATV" ||
        editorType === "BUGGY" ||
        isAtvTour ||
        isBuggyTour ||
        /jet\s*ski/i.test(serviceName))
  );

  const isAquaThrill = Boolean(
    !isSireyElephants &&
      !isJetskiTour &&
      (editorType === "AQUATHRILL" ||
        /aquathrill|aqua\s*thrill/i.test(serviceName) ||
        fullService?.pricingType === "PER_PACKAGE" ||
        packages.length > 0)
  );

  const isGeneralTour = !isJetskiTour && !isAquaThrill && !isSireyElephants;

  const activePackage = packages.find((p) => p.id === selectedPackageId);
  const activeZone = pickupZones.find((z) => z.id === selectedPickupZoneId);

  const effectivePackageQuantity = isJetskiTour ? packageQuantity : 1;
  const perUnitMaxCapacity = activePackage?.maxCapacity || (isJetskiTour ? 2 : 50);
  const maxCapacity = isJetskiTour
    ? perUnitMaxCapacity * effectivePackageQuantity
    : activePackage?.maxCapacity || 50;
  const minPax = activePackage?.minPax || 1;

  // Clamp rider / passenger count when package variant or Jet Ski quantity changes,
  // without resetting unrelated fields (travel date, session, pickup, hotel, notes).
  React.useEffect(() => {
    if ((isJetskiTour || isAquaThrill) && activePackage) {
      const cap = isJetskiTour
        ? (activePackage.maxCapacity || 2) * packageQuantity
        : activePackage.maxCapacity || 50;
      const min = activePackage.minPax || 1;
      setAdults((prev) => {
        if (prev > cap) return cap;
        if (prev < min) return min;
        return prev;
      });
    }
  }, [isJetskiTour, isAquaThrill, activePackage, packageQuantity]);

  if (!booking) return null;

  const totalPassengers =
    isJetskiTour || isAquaThrill ? adults : adults + children + infants;

  const combinedPickupLocation = roomNumber.trim()
    ? hotelName.trim()
      ? `${hotelName.trim()} (Room ${roomNumber.trim()})`
      : `Room ${roomNumber.trim()}`
    : hotelName.trim();

  // Track original values for review diff
  const originalParsed = parseStaffNotes(booking.notes);
  const originalTravelDate = booking.availability?.date
    ? new Date(booking.availability.date).toISOString().split("T")[0]
    : originalParsed.travelDate || "";
  const originalAdults = originalParsed.guests.adults || 1;
  const originalChildren = originalParsed.guests.children || 0;
  const originalInfants = originalParsed.guests.infants || 0;
  const originalPackageQuantity = Math.max(
    1,
    Math.min(20, Math.floor(Number((booking as any).packageQuantity ?? 1)) || 1)
  );
  const originalPickup = originalParsed.pickupLocation || (booking as any).pickupLocation || "";
  const originalTimeSlotId = (booking as any).timeSlotId || "";
  const originalPrivateTransfer = Boolean((booking as any).isPrivateTransfer);

  const hasDateChanged = travelDate !== originalTravelDate;
  const hasGuestCountChanged =
    isJetskiTour || isAquaThrill
      ? adults !== originalAdults
      : adults !== originalAdults || children !== originalChildren || infants !== originalInfants;
  const hasPackageQuantityChanged =
    isJetskiTour && packageQuantity !== originalPackageQuantity;
  const hasPickupChanged = combinedPickupLocation !== originalPickup;
  const hasPackageChanged = Boolean(
    selectedPackageId && selectedPackageId !== (booking as any).packageId
  );
  const hasTimeSlotChanged = Boolean(
    selectedTimeSlotId && selectedTimeSlotId !== originalTimeSlotId
  );
  const hasZoneChanged = selectedPickupZoneId !== ((booking as any).pickupZoneId || "");
  const hasPrivateTransferChanged = isPrivateTransfer !== originalPrivateTransfer;
  const hasDiscountApplied = applyDiscount && parseFloat(discountValue) > 0;

  const hasAnyChanges =
    customerName !== (booking.customer?.name || "") ||
    customerEmail !== (booking.customer?.email || "") ||
    customerPhone !== (booking.customer?.phone || "") ||
    hasDateChanged ||
    hasGuestCountChanged ||
    hasPackageQuantityChanged ||
    hasPickupChanged ||
    hasPackageChanged ||
    hasTimeSlotChanged ||
    hasZoneChanged ||
    hasPrivateTransferChanged ||
    hasDiscountApplied;

  // Financial calculations: original vs projected
  const currency = booking.currency || "THB";
  const originalBookingTotal = Number(booking.finalPrice ?? booking.basePrice ?? 0);
  const previouslyPaid = (booking.payments || [])
    .filter((p: any) => p.status === "VERIFIED")
    .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);

  // Projected new pricing calculation
  let projectedBasePrice = originalBookingTotal;

  if (activePackage) {
    const pkgPrice = Number(activePackage.sellingPrice || 0);
    if (isSireyElephants) {
      const progMeta = ((fullService as any)?.metadata?.programs || []).find(
        (p: any) => p.id === activePackage.id || p.name === activePackage.name
      );
      const adultRate = pkgPrice;
      let childRate =
        progMeta && typeof progMeta.childPrice === "number"
          ? Number(progMeta.childPrice)
          : adultRate;
      if (!progMeta && /program 2|bathe/i.test(activePackage.name)) {
        childRate = 2500;
      } else if (!progMeta && /program 1|feed/i.test(activePackage.name)) {
        childRate = 900;
      }
      projectedBasePrice = adults * adultRate + children * childRate;
    } else if (isJetskiTour) {
      // Selected Model Price × Number of Jet Skis (rider count must NOT multiply vehicle price)
      projectedBasePrice = Math.round(pkgPrice * packageQuantity * 100) / 100;
    } else {
      // AquaThrill / Per-boat charter pricing
      projectedBasePrice = pkgPrice;
    }
  } else if (booking.basePrice && originalAdults > 0) {
    const estimatedPerAdult = originalBookingTotal / originalAdults;
    projectedBasePrice = adults * estimatedPerAdult + children * (estimatedPerAdult * 0.7);
  }

  // Zone surcharge
  let projectedPickupSurcharge = 0;
  if (activeZone) {
    if (isPrivateTransfer && activeZone.hasPrivateTransfer) {
      projectedPickupSurcharge = Number(activeZone.privateTransferCharge ?? 1600);
    } else {
      const stdCharge = Number(activeZone.surchargeAmount ?? 0);
      if (activeZone.surchargeUnit === "PER_PERSON") {
        const isMin2PaxZone =
          /layan|paklok|yamu|ao por|naithon|airport|naiyang|maikhao/i.test(
            activeZone.zoneName || ""
          );
        const chargedPax = isMin2PaxZone ? Math.max(2, totalPassengers) : totalPassengers;
        projectedPickupSurcharge = stdCharge * chargedPax;
      } else {
        projectedPickupSurcharge = stdCharge;
      }
    }
  }

  let projectedSubtotal = projectedBasePrice + projectedPickupSurcharge;
  if (applyDiscount && parseFloat(discountValue) > 0) {
    const val = parseFloat(discountValue);
    if (discountType === "PERCENTAGE") {
      projectedSubtotal = Math.max(0, projectedSubtotal - (projectedSubtotal * val) / 100);
    } else {
      projectedSubtotal = Math.max(0, projectedSubtotal - val);
    }
  }

  const projectedFinal = Math.round(projectedSubtotal * 100) / 100;
  const projectedAdditionalDue = Math.max(
    0,
    Math.round((projectedFinal - previouslyPaid) * 100) / 100
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setGeneralError(null);

    const validationErrors: Record<string, string> = {};

    if (isJetskiTour) {
      if (packageQuantity < 1 || packageQuantity > 20) {
        validationErrors.packageQuantity = "Number of Jet Skis must be between 1 and 20";
      }
      if (adults < minPax) {
        validationErrors.passengers = `At least ${minPax} rider is required`;
      } else if (adults > maxCapacity) {
        validationErrors.passengers = `Number of riders (${adults}) exceeds capacity of ${maxCapacity} across ${packageQuantity} Jet Ski${packageQuantity > 1 ? "s" : ""}`;
      }
    } else if (isAquaThrill) {
      if (adults < minPax) {
        validationErrors.passengers = `Selected boat requires at least ${minPax} passenger(s)`;
      } else if (activePackage && adults > maxCapacity) {
        validationErrors.passengers = `Total passengers (${adults}) exceeds boat capacity of ${maxCapacity}`;
      }
    } else {
      if (adults < 1) {
        validationErrors.adults = "At least 1 adult is required";
      }
      if (activePackage) {
        if (totalPassengers > (activePackage.maxCapacity || 50)) {
          validationErrors.passengers = `Total passengers (${totalPassengers}) exceeds package limit of ${activePackage.maxCapacity}`;
        }
        if (totalPassengers < (activePackage.minPax || 1)) {
          validationErrors.passengers = `Selected package requires minimum ${activePackage.minPax} passenger(s)`;
        }
      }
    }

    if (applyDiscount) {
      const val = parseFloat(discountValue);
      if (isNaN(val) || val <= 0) {
        validationErrors.discountValue = "Discount must be greater than 0";
      } else if (discountType === "PERCENTAGE" && val > 100) {
        validationErrors.discountValue = "Percentage cannot exceed 100%";
      }
      if (!discountReason.trim()) {
        validationErrors.discountReason = "Reason is mandatory when applying a discount";
      }
    }

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    try {
      const discountPayload =
        applyDiscount && parseFloat(discountValue) > 0
          ? {
              discountType,
              discountValue: parseFloat(discountValue),
              reason: discountReason.trim(),
            }
          : undefined;

      const res = await amendBooking({
        bookingId: booking.id,
        customerName: customerName.trim() || undefined,
        customerEmail: customerEmail.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        travelDate: travelDate.trim() || undefined,
        ...(selectedPackageId ? { packageId: selectedPackageId } : {}),
        ...(isJetskiTour ? { packageQuantity } : {}),
        ...(selectedTimeSlotId ? { timeSlotId: selectedTimeSlotId } : {}),
        ...(selectedPickupZoneId ? { pickupZoneId: selectedPickupZoneId } : {}),
        ...(activeZone?.hasPrivateTransfer ? { isPrivateTransfer } : {}),
        adults,
        children: isJetskiTour || isAquaThrill ? 0 : children,
        infants: isJetskiTour || isAquaThrill ? 0 : infants,
        ...(departureTime.trim() ? { departureTime: departureTime.trim() } : {}),
        pickupLocation: combinedPickupLocation || undefined,
        notes: specialNotes.trim() || undefined,
        discount: discountPayload,
      }).unwrap();

      const amendedBooking = (res as any)?.data || res;
      const newTotal = Number(amendedBooking?.finalPrice ?? projectedFinal);
      const addDue = Math.max(0, Math.round((newTotal - previouslyPaid) * 100) / 100);

      if (addDue > 0) {
        setAmendSuccessData({
          bookingId: booking.id,
          newTotal,
          previouslyPaid,
          additionalDue: addDue,
          currency: amendedBooking?.currency || currency,
        });
        onSuccess?.();
      } else {
        onSuccess?.();
        onClose();
      }
    } catch (err: any) {
      setGeneralError(err?.data?.message || err?.message || "Failed to update booking");
    }
  };

  const handleGeneratePaymentLink = async () => {
    if (!amendSuccessData?.bookingId) return;
    setPaymentLinkError(null);

    try {
      const res = await generatePaymentLink({
        bookingId: amendSuccessData.bookingId,
      }).unwrap();

      const linkData = (res as any)?.data || res;
      if (linkData?.paymentUrl) {
        setGeneratedPaymentUrl(linkData.paymentUrl);
        setPaymentExpiry(linkData.expiresAt || null);
      }
    } catch (err: any) {
      setPaymentLinkError(
        err?.data?.message || err?.message || "Failed to generate payment link for additional balance."
      );
    }
  };

  if (amendSuccessData) {
    return (
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        title="Booking Amended — Additional Payment Required"
        description={`Booking #${amendSuccessData.bookingId.slice(0, 8)} price updated`}
        size="md"
      >
        <div className="space-y-4 pt-1" data-testid="amend-success-payment-view">
          {/* Success Banner */}
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div className="flex-1 text-xs">
              <h4 className="font-bold text-[#18282A]">Additional Balance Due</h4>
              <p className="text-[#5C6C6E] mt-0.5">
                The amendment increased the booking total. The customer has already paid {formatReportMoney(amendSuccessData.previouslyPaid, amendSuccessData.currency)}. Only the incremental amount is due.
              </p>
            </div>
          </div>

          {/* Financial Breakdown Table */}
          <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3.5 text-xs space-y-2">
            <div className="flex justify-between items-center text-[#74818A]">
              <span>Previously Paid:</span>
              <span className="font-semibold text-emerald-700">
                {formatReportMoney(amendSuccessData.previouslyPaid, amendSuccessData.currency)}
              </span>
            </div>
            <div className="flex justify-between items-center text-[#74818A]">
              <span>Updated Total Amount:</span>
              <span className="font-semibold text-[#18282A]">
                {formatReportMoney(amendSuccessData.newTotal, amendSuccessData.currency)}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-[#E5EAED] font-bold">
              <span className="text-[#18282A]">Additional Amount Due:</span>
              <span className="text-amber-800 text-sm" data-testid="amend-additional-due-amount">
                {formatReportMoney(amendSuccessData.additionalDue, amendSuccessData.currency)}
              </span>
            </div>
          </div>

          {/* Payment Link Generator or Generated Link */}
          {generatedPaymentUrl ? (
            <div className="rounded-xl border border-[#176779]/30 bg-[#F0F7F8] p-3.5 text-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-[#176779]">
                  <LinkIcon className="h-4 w-4" />
                  <span>Incremental Payment Link</span>
                </div>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium">
                  Active (Charges {formatReportMoney(amendSuccessData.additionalDue, amendSuccessData.currency)})
                </span>
              </div>
              <p className="text-[11px] text-[#465D61]">
                Share this secure link with the customer to pay the remaining balance via Omise card payment.
                {paymentExpiry && ` Valid until ${new Date(paymentExpiry).toLocaleDateString()}.`}
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={generatedPaymentUrl}
                  className="flex-1 text-xs bg-white border border-[#CCD7DC] rounded-lg px-2.5 py-1.5 text-[#18282A] font-mono h-8 focus:outline-none"
                  data-testid="amend-payment-url-input"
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
                  className="h-8 px-2.5 bg-white text-xs font-medium text-[#18282A] border-[#CCD7DC] hover:bg-[#F8FAFB] shrink-0"
                  data-testid="amend-copy-link-btn"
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
                    `Hello ${customerName || "Customer"}, here is your payment link for the additional balance of ${formatReportMoney(
                      amendSuccessData.additionalDue,
                      amendSuccessData.currency
                    )} on booking #${amendSuccessData.bookingId.slice(0, 8)}: ${generatedPaymentUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center h-8 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium shrink-0"
                  data-testid="amend-whatsapp-btn"
                >
                  <Share2 className="h-3.5 w-3.5 mr-1" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] p-4 text-center space-y-2">
              <p className="text-xs text-[#64748B]">
                Generate an Omise card payment link for the customer to settle only the additional{" "}
                <span className="font-semibold text-[#18282A]">
                  {formatReportMoney(amendSuccessData.additionalDue, amendSuccessData.currency)}
                </span>
                .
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
                disabled={isGeneratingLink}
                className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664] cursor-pointer inline-flex items-center gap-1.5"
                data-testid="amend-generate-payment-link-btn"
              >
                {isGeneratingLink ? (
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

          {/* Footer Action */}
          <div className="flex items-center justify-end border-t border-[#E5EAED] pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs font-medium cursor-pointer"
              data-testid="amend-success-close-btn"
            >
              Done
            </Button>
          </div>
        </div>
      </Dialog>
    );
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Booking"
      description={`Universal booking editor for #${booking.id.slice(0, 8)} (${booking.service?.name || "Tour"})`}
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5 pt-2" data-testid="universal-booking-edit-form">
        {generalError && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{generalError}</span>
          </div>
        )}

        {/* 1. Customer Information */}
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
            <User className="h-3.5 w-3.5 text-[#176779]" />
            <span>Lead Traveler Details</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Full Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name"
                className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none"
                data-testid="edit-customer-name-input"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Email</label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="customer@email.com"
                className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none truncate"
                data-testid="edit-customer-email-input"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Phone Number</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+66..."
                className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none truncate"
                data-testid="edit-customer-phone-input"
              />
            </div>
          </div>
        </div>

        {/* 2. Service Specific Packages & Time Slots */}
        {packages.length > 0 && (
          <div className="space-y-3 border-t border-[#E5EAED] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
              <Ship className="h-3.5 w-3.5 text-[#176779]" />
              <span>
                {isJetskiTour
                  ? "Jet Ski Model & Safari Package"
                  : isAquaThrill
                    ? "Speedboat Variant / Charter Duration"
                    : isSireyElephants
                      ? "Elephant Program"
                      : "Package Variant"}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {packages.map((pkg) => {
                const isSelected = selectedPackageId === pkg.id;
                return (
                  <button
                    key={pkg.id}
                    type="button"
                    onClick={() => setSelectedPackageId(pkg.id)}
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#176779] bg-[#E8F8F5] ring-1 ring-[#176779]"
                        : "border-[#E5EAED] bg-[#F8FAFB] hover:border-[#CCD7DC]"
                    }`}
                    data-testid={`edit-package-option-${pkg.id}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <span className="text-xs font-bold text-[#18282A]">{pkg.name}</span>
                      <span className="text-xs font-bold text-[#176779]">
                        {formatReportMoney(pkg.sellingPrice, booking.currency || "THB")}
                      </span>
                    </div>
                    <div className="text-[10px] text-[#74818A] flex items-center gap-2">
                      {pkg.duration && <span>{pkg.duration}</span>}
                      {pkg.maxCapacity && (
                        <span>
                          {isJetskiTour
                            ? `Max: ${pkg.maxCapacity} riders/ski`
                            : `Max: ${pkg.maxCapacity} pax`}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Departure Sessions & Time Slots */}
        {timeSlots.length > 0 && (
          <div className="space-y-3 border-t border-[#E5EAED] pt-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
              <Clock className="h-3.5 w-3.5 text-[#176779]" />
              <span>Departure Session</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {timeSlots.map((slot) => {
                const isSelected = selectedTimeSlotId === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => {
                      setSelectedTimeSlotId(slot.id);
                      setDepartureTime(slot.departureTime);
                    }}
                    className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#176779] bg-[#E8F8F5] ring-1 ring-[#176779]"
                        : "border-[#E5EAED] bg-[#F8FAFB] hover:border-[#CCD7DC]"
                    }`}
                    data-testid={`edit-timeslot-option-${slot.id}`}
                  >
                    <div className="text-xs font-bold text-[#18282A]">{slot.name}</div>
                    <div className="text-[10px] text-[#74818A]">Departure: {slot.departureTime}</div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. Travel Date & Package-Specific Quantity / Passenger Controls */}
        <div className="space-y-4 border-t border-[#E5EAED] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#176779]" />
            <span>
              {isJetskiTour
                ? "Travel Date, Jet Skis & Riders"
                : isAquaThrill
                  ? "Travel Date & Passengers"
                  : "Travel Date & Passenger Count"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Travel Date</label>
              <SingleDatePicker
                value={travelDate}
                onChange={(nextDate) => setTravelDate(nextDate)}
                placeholder="Select travel date"
                triggerClassName="h-9 text-xs rounded-lg border-[#CCD7DC] bg-white"
                data-testid="edit-travel-date-input"
              />
            </div>

            {timeSlots.length === 0 && (
              <div>
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">
                  Departure Time (Optional)
                </label>
                <input
                  type="text"
                  value={departureTime}
                  onChange={(e) => setDepartureTime(e.target.value)}
                  placeholder="e.g. 09:00 AM"
                  className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] focus:border-[#176779] focus:outline-none"
                  data-testid="edit-departure-time-input"
                />
              </div>
            )}
          </div>

          {/* Tour-Type-Specific Passenger / Quantity Controls */}
          {isJetskiTour ? (
            <div data-testid="amend-jetski-controls">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider block">
                  Jet Skis &amp; Riders (Max {maxCapacity} riders across {packageQuantity} Jet Ski
                  {packageQuantity > 1 ? "s" : ""})
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <PassengerCounter
                  label="Number of Jet Skis"
                  sublabel="1 – 20 units"
                  value={packageQuantity}
                  min={1}
                  max={20}
                  onChange={setPackageQuantity}
                  testIdPrefix="amend-jetski-quantity"
                />
                <PassengerCounter
                  label="Number of Riders"
                  sublabel={`Max ${maxCapacity} riders`}
                  value={adults}
                  min={minPax}
                  max={maxCapacity}
                  onChange={setAdults}
                  testIdPrefix="amend-riders"
                />
              </div>
              {errors.packageQuantity && (
                <p className="text-[10px] text-rose-600 mt-1.5 font-medium">{errors.packageQuantity}</p>
              )}
              {errors.passengers && (
                <p className="text-[10px] text-rose-600 mt-1.5 font-medium">{errors.passengers}</p>
              )}
            </div>
          ) : isAquaThrill ? (
            <div data-testid="amend-aquathrill-controls">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider block">
                  Number of Passengers (Selected Boat Capacity: {maxCapacity} pax)
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <PassengerCounter
                  label="Number of Passengers"
                  sublabel={`Min ${minPax} · Max ${maxCapacity} pax`}
                  value={adults}
                  min={minPax}
                  max={maxCapacity}
                  onChange={setAdults}
                  testIdPrefix="amend-passengers"
                />
              </div>
              {errors.passengers && (
                <p className="text-[10px] text-rose-600 mt-1.5 font-medium">{errors.passengers}</p>
              )}
            </div>
          ) : (
            <div data-testid="amend-standard-passenger-controls">
              <div className="flex items-center justify-between mb-2">
                <label className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider block">
                  Passengers (Total: {totalPassengers} / Max: {maxCapacity})
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <PassengerCounter
                  label="Adults"
                  sublabel={`Min ${minPax}`}
                  value={adults}
                  min={minPax}
                  max={maxCapacity}
                  onChange={setAdults}
                  testIdPrefix="amend-adults"
                />
                <PassengerCounter
                  label="Children"
                  sublabel="Ages 4-11"
                  value={children}
                  min={0}
                  max={Math.max(0, maxCapacity - adults)}
                  onChange={setChildren}
                  testIdPrefix="amend-children"
                />
                <PassengerCounter
                  label="Infants"
                  sublabel="Under 4"
                  value={infants}
                  min={0}
                  max={Math.max(0, maxCapacity - adults - children)}
                  onChange={setInfants}
                  testIdPrefix="amend-infants"
                />
              </div>
              {errors.passengers && (
                <p className="text-[10px] text-rose-600 mt-1.5 font-medium">{errors.passengers}</p>
              )}
              {errors.adults && (
                <p className="text-[10px] text-rose-600 mt-1.5 font-medium">{errors.adults}</p>
              )}
            </div>
          )}
        </div>

        {/* 5. Pickup Location & Transfers */}
        <div className="space-y-4 border-t border-[#E5EAED] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
            <MapPin className="h-3.5 w-3.5 text-[#176779]" />
            <span>Pickup &amp; Transfer Details</span>
          </div>

          {pickupZones.length > 0 && (
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">
                Pickup Zone
              </label>
              <CustomSelect
                size="sm"
                searchable
                searchPlaceholder="Search pickup zone..."
                value={selectedPickupZoneId}
                onChange={(nextVal) => setSelectedPickupZoneId(String(nextVal))}
                options={[
                  { value: "", label: "No Zone / Direct Pier Arrival" },
                  ...pickupZones.map((z) => ({
                    value: z.id,
                    label: `${z.zoneName} (Surcharge: ${formatReportMoney(z.surchargeAmount, "THB")})`,
                  })),
                ]}
                triggerClassName="h-9 text-xs rounded-lg border-[#CCD7DC] bg-white"
                data-testid="edit-pickup-zone-select"
              />
            </div>
          )}

          {activeZone?.hasPrivateTransfer && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-teal-50 border border-teal-200">
              <input
                type="checkbox"
                id="private-transfer-toggle"
                checked={isPrivateTransfer}
                onChange={(e) => setIsPrivateTransfer(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                data-testid="edit-private-transfer-checkbox"
              />
              <label htmlFor="private-transfer-toggle" className="text-xs text-teal-900 cursor-pointer">
                Private Transfer Upgrade (+
                {formatReportMoney(activeZone.privateTransferCharge || 1600, "THB")})
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className={isGeneralTour ? "sm:col-span-2" : ""}>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">
                {isGeneralTour ? "Pickup Hotel / Location" : "Hotel Name"}
              </label>
              <input
                type="text"
                value={hotelName}
                onChange={(e) => setHotelName(e.target.value)}
                placeholder="Hotel name or meeting point"
                className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none"
                data-testid="edit-pickup-location-input"
              />
            </div>
            {!isGeneralTour && (
              <div>
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">
                  Room Number
                </label>
                <input
                  type="text"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                  placeholder="e.g. 302"
                  className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none"
                  data-testid="edit-room-number-input"
                />
              </div>
            )}
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">
                {isSireyElephants ? "Additional Requests" : "Special Requests / Dietary"}
              </label>
              <input
                type="text"
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                placeholder="Vegetarian, extra life jackets, etc."
                className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none"
                data-testid="edit-special-notes-input"
              />
            </div>
          </div>
        </div>

        {/* 6. Direct Staff Discount Adjustment */}
        <div className="border-t border-[#E5EAED] pt-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#18282A] uppercase tracking-wider flex items-center gap-1.5">
              <DollarSign className="h-3.5 w-3.5 text-[#176779]" />
              Staff Price Discount
            </span>
            <button
              type="button"
              onClick={() => setApplyDiscount(!applyDiscount)}
              className="text-xs font-semibold text-[#176779] hover:underline cursor-pointer"
            >
              {applyDiscount ? "Remove Discount" : "+ Apply Direct Discount"}
            </button>
          </div>

          {applyDiscount && (
            <div className="rounded-xl bg-[#F8FAFB] border border-[#CCD7DC] p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Discount Type</label>
                  <CustomSelect
                    options={DISCOUNT_TYPE_OPTIONS}
                    value={discountType}
                    onChange={(val) => setDiscountType(val as "PERCENTAGE" | "FIXED_AMOUNT")}
                    size="sm"
                    className="w-full"
                    triggerClassName="w-full h-9 border-[#CCD7DC] bg-white text-xs"
                    data-testid="amend-discount-type-select"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Discount Value</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === "PERCENTAGE" ? "10" : "500"}
                    className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none"
                    data-testid="amend-discount-value-input"
                  />
                  {errors.discountValue && (
                    <p className="text-[10px] text-rose-600 mt-1">{errors.discountValue}</p>
                  )}
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Reason for Discount</label>
                  <input
                    type="text"
                    value={discountReason}
                    onChange={(e) => setDiscountReason(e.target.value)}
                    placeholder="Loyal customer, VIP promotion, etc."
                    className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none"
                    data-testid="amend-discount-reason-input"
                  />
                  {errors.discountReason && (
                    <p className="text-[10px] text-rose-600 mt-1">{errors.discountReason}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 7. Pre-Submission Change Summary Review */}
        {hasAnyChanges && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 space-y-3">
            <div>
              <span className="text-[11px] font-bold text-amber-900 uppercase tracking-wider block flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                Review Unsaved Changes
              </span>
              <ul className="text-xs text-amber-950 mt-1.5 space-y-1 list-disc pl-4 font-mono">
                {customerName !== (booking.customer?.name || "") && (
                  <li>
                    Customer Name: &quot;{booking.customer?.name}&quot; → &quot;{customerName}&quot;
                  </li>
                )}
                {hasDateChanged && (
                  <li>
                    Travel Date: {originalTravelDate || "None"} → {travelDate || "None"}
                  </li>
                )}
                {hasPackageQuantityChanged && (
                  <li>
                    Number of Jet Skis: {originalPackageQuantity} → {packageQuantity}
                  </li>
                )}
                {hasGuestCountChanged && (
                  <li>
                    {isJetskiTour
                      ? `Riders: ${originalAdults} → ${adults}`
                      : isAquaThrill
                        ? `Passengers: ${originalAdults} → ${adults}`
                        : `Passengers: ${originalAdults}A, ${originalChildren}C, ${originalInfants}I → ${adults}A, ${children}C, ${infants}I`}
                  </li>
                )}
                {hasPickupChanged && (
                  <li>
                    Pickup Location: &quot;{originalPickup || "None"}&quot; → &quot;{combinedPickupLocation || "None"}&quot;
                  </li>
                )}
                {hasPackageChanged && (
                  <li>
                    Package: Updated to {activePackage?.name || selectedPackageId}
                  </li>
                )}
                {hasZoneChanged && (
                  <li>
                    Pickup Zone: Updated to {activeZone?.zoneName || "Direct Pier Arrival"}
                  </li>
                )}
                {hasPrivateTransferChanged && (
                  <li>
                    Private Transfer: {originalPrivateTransfer ? "Yes" : "No"} → {isPrivateTransfer ? "Yes" : "No"}
                  </li>
                )}
                {hasDiscountApplied && (
                  <li>
                    Discount Applied: {discountValue} ({discountType})
                  </li>
                )}
              </ul>
            </div>

            {/* Financial Diff Table */}
            <div className="rounded-lg border border-amber-200/80 bg-white/90 p-2.5 text-xs space-y-1.5" data-testid="amend-financial-diff-table">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#74818A] block">
                Financial Impact Preview
              </span>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-[#74818A] block text-[11px]">Previous Booking Total:</span>
                  <span className="font-semibold text-[#18282A]" data-testid="amend-previous-total">
                    {formatReportMoney(originalBookingTotal, currency)}
                  </span>
                </div>
                <div>
                  <span className="text-[#74818A] block text-[11px]">Updated Booking Total:</span>
                  <span className="font-semibold text-[#18282A]" data-testid="amend-updated-total">
                    {formatReportMoney(projectedFinal, currency)}
                  </span>
                </div>
                {projectedPickupSurcharge > 0 && (
                  <div className="col-span-2">
                    <span className="text-[#74818A] block text-[11px]">Pickup / Transfer Surcharge:</span>
                    <span className="font-semibold text-[#18282A]" data-testid="amend-pickup-surcharge">
                      {formatReportMoney(projectedPickupSurcharge, currency)}
                    </span>
                  </div>
                )}
                <div>
                  <span className="text-[#74818A] block text-[11px]">Previously Paid:</span>
                  <span className="font-semibold text-emerald-700" data-testid="amend-previously-paid">
                    {formatReportMoney(previouslyPaid, currency)}
                  </span>
                </div>
                <div>
                  <span className="text-[#74818A] block text-[11px]">Additional Amount Due:</span>
                  <span className={`font-bold ${projectedAdditionalDue > 0 ? "text-amber-800" : "text-[#18282A]"}`} data-testid="amend-projected-additional-due">
                    {formatReportMoney(projectedAdditionalDue, currency)}
                  </span>
                </div>
              </div>
              {projectedAdditionalDue > 0 && (
                <p className="text-[10px] text-amber-800 pt-1 border-t border-amber-100">
                  ℹ️ Saving this amendment will allow generating a payment link for strictly {formatReportMoney(projectedAdditionalDue, currency)}.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Actions Footer */}
        <div className="flex items-center justify-end gap-2 border-t border-[#E5EAED] pt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="text-xs cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={isLoading || isLoadingService}
            className="bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664] cursor-pointer"
            data-testid="amend-booking-submit-btn"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5 mr-1.5" />
                Save Changes
              </>
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

