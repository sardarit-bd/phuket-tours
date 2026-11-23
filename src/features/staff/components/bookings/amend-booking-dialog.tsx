"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";
import { useAmendStaffBookingMutation } from "@/features/admin/api/admin-api";
import type { StaffBookingRecord } from "@/features/admin/types/admin-bookings";
import {
  User,
  Calendar,
  DollarSign,
  AlertCircle,
  Loader2,
  Save,
  Minus,
  Plus,
} from "lucide-react";
import { parseStaffNotes } from "./staff-booking-details-dialog";

export interface AmendBookingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  booking: StaffBookingRecord | null;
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

export function AmendBookingDialog({
  isOpen,
  onClose,
  booking,
  onSuccess,
}: AmendBookingDialogProps) {
  const [amendBooking, { isLoading }] = useAmendStaffBookingMutation();

  const [customerName, setCustomerName] = React.useState("");
  const [customerEmail, setCustomerEmail] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");

  const [travelDate, setTravelDate] = React.useState("");
  const [adults, setAdults] = React.useState(1);
  const [children, setChildren] = React.useState(0);
  const [infants, setInfants] = React.useState(0);
  const [pickupLocation, setPickupLocation] = React.useState("");
  const [specialNotes, setSpecialNotes] = React.useState("");

  const [applyDiscount, setApplyDiscount] = React.useState(false);
  const [discountType, setDiscountType] = React.useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [discountValue, setDiscountValue] = React.useState("");
  const [discountReason, setDiscountReason] = React.useState("");

  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [generalError, setGeneralError] = React.useState<string | null>(null);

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
      setPickupLocation(parsed.pickupLocation || "");
      setSpecialNotes(parsed.specialRequests || "");

      // Reset discount
      setApplyDiscount(false);
      setDiscountType("PERCENTAGE");
      setDiscountValue("");
      setDiscountReason("");

      setErrors({});
      setGeneralError(null);
    }
  }, [booking, isOpen]);

  if (!booking) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setGeneralError(null);

    const validationErrors: Record<string, string> = {};

    if (adults < 1) {
      validationErrors.adults = "At least 1 adult is required";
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
      const discountPayload = applyDiscount && parseFloat(discountValue) > 0 ? {
        discountType,
        discountValue: parseFloat(discountValue),
        reason: discountReason.trim(),
      } : undefined;

      await amendBooking({
        bookingId: booking.id,
        customerName: customerName.trim() || undefined,
        customerEmail: customerEmail.trim() || undefined,
        customerPhone: customerPhone.trim() || undefined,
        travelDate: travelDate.trim() || undefined,
        adults,
        children,
        infants,
        pickupLocation: pickupLocation.trim() || undefined,
        notes: specialNotes.trim() || undefined,
        discount: discountPayload,
      }).unwrap();

      onSuccess?.();
      onClose();
    } catch (err: any) {
      setGeneralError(err?.data?.message || err?.message || "Failed to update booking");
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Edit Booking"
      description={`Update passenger, travel, or customer details for #${booking.id.slice(0, 8)}`}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5 pt-2" data-testid="amend-booking-modal-form">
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
            <span>Customer Details</span>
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
              />
            </div>
          </div>
        </div>

        {/* 2. Travel & Passengers */}
        <div className="space-y-4 border-t border-[#E5EAED] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#176779]" />
            <span>Travel &amp; Passenger Count</span>
          </div>

          {/* Travel Date */}
          <div>
            <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Travel Date</label>
            <input
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              className="w-full sm:max-w-xs h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] focus:border-[#176779] focus:outline-none"
            />
          </div>

          {/* Passenger Stepper Counters */}
          <div>
            <label className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider block mb-2">
              Passengers
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <PassengerCounter
                label="Adults"
                sublabel="Min 1"
                value={adults}
                min={1}
                max={50}
                onChange={setAdults}
                testIdPrefix="amend-adults"
              />
              <PassengerCounter
                label="Children"
                sublabel="Ages 4-11"
                value={children}
                min={0}
                max={50}
                onChange={setChildren}
                testIdPrefix="amend-children"
              />
              <PassengerCounter
                label="Infants"
                sublabel="Under 4"
                value={infants}
                min={0}
                max={50}
                onChange={setInfants}
                testIdPrefix="amend-infants"
              />
            </div>
            {errors.adults && <p className="text-[10px] text-rose-600 mt-1.5">{errors.adults}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Pickup Hotel / Location</label>
              <input
                type="text"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder="Hotel name or meeting point"
                className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1.5">Special Notes / Dietary</label>
              <input
                type="text"
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                placeholder="Vegetarian, extra life jackets, etc."
                className="w-full h-9 text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 text-[#18282A] placeholder:text-[#96A4AB] focus:border-[#176779] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 3. Direct Staff Discount Adjustment */}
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
            disabled={isLoading}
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
