"use client";

import * as React from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAmendStaffBookingMutation } from "@/features/admin/api/admin-api";
import type { StaffBookingRecord } from "@/features/admin/types/admin-bookings";
import {
  User,
  Calendar,
  DollarSign,
  MapPin,
  FileText,
  AlertCircle,
  Loader2,
  Save,
  Users,
} from "lucide-react";

export interface AmendBookingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  booking: StaffBookingRecord | null;
  onSuccess?: () => void;
}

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
      setCustomerName(booking.customer?.name || "");
      setCustomerEmail(booking.customer?.email || "");
      setCustomerPhone(booking.customer?.phone || "");

      // Parse travelDate, guests, pickup, and special notes from notes string
      const rawNotes = booking.notes || "";
      let parsedDate = "";
      let parsedAdults = 1;
      let parsedChildren = 0;
      let parsedInfants = 0;
      let parsedPickup = "";
      let parsedNotes = "";

      if (booking.availability?.date) {
        parsedDate = new Date(booking.availability.date).toISOString().split("T")[0];
      }

      const segments = rawNotes.split(" | ");
      for (const seg of segments) {
        if (!parsedDate && seg.startsWith("Travel Date: ")) {
          parsedDate = seg.replace("Travel Date: ", "").trim();
        } else if (seg.startsWith("Guests: ")) {
          const gStr = seg.replace("Guests: ", "");
          const a = gStr.match(/(\d+)\s*Adult/i);
          const c = gStr.match(/(\d+)\s*Child/i);
          const i = gStr.match(/(\d+)\s*Infant/i);
          if (a) parsedAdults = parseInt(a[1], 10);
          if (c) parsedChildren = parseInt(c[1], 10);
          if (i) parsedInfants = parseInt(i[1], 10);
        } else if (seg.startsWith("Pickup: ") || seg.startsWith("Hotel: ")) {
          parsedPickup = seg.replace(/^(Pickup|Hotel):\s*/i, "").trim();
        } else if (!seg.startsWith("Contact: ") && !seg.startsWith("Departure: ")) {
          parsedNotes = parsedNotes ? `${parsedNotes} | ${seg}` : seg;
        }
      }

      setTravelDate(parsedDate);
      setAdults(parsedAdults);
      setChildren(parsedChildren);
      setInfants(parsedInfants);
      setPickupLocation(parsedPickup);
      setSpecialNotes(parsedNotes);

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
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Full Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer name"
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Email</label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="customer@email.com"
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Phone Number</label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="+66..."
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* 2. Travel & Passengers */}
        <div className="space-y-3 border-t border-[#E5EAED] pt-4">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
            <Calendar className="h-3.5 w-3.5 text-[#176779]" />
            <span>Travel &amp; Passenger Count</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Travel Date</label>
              <input
                type="date"
                value={travelDate}
                onChange={(e) => setTravelDate(e.target.value)}
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Adults (min 1)</label>
              <input
                type="number"
                min={1}
                max={50}
                value={adults}
                onChange={(e) => setAdults(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
              {errors.adults && <p className="text-[10px] text-rose-600 mt-0.5">{errors.adults}</p>}
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Children</label>
              <input
                type="number"
                min={0}
                max={50}
                value={children}
                onChange={(e) => setChildren(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Infants</label>
              <input
                type="number"
                min={0}
                max={50}
                value={infants}
                onChange={(e) => setInfants(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Pickup Hotel / Location</label>
              <input
                type="text"
                value={pickupLocation}
                onChange={(e) => setPickupLocation(e.target.value)}
                placeholder="Hotel name or meeting point"
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Special Notes / Dietary</label>
              <input
                type="text"
                value={specialNotes}
                onChange={(e) => setSpecialNotes(e.target.value)}
                placeholder="Vegetarian, extra life jackets, etc."
                className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-3 py-2 text-[#18282A] focus:border-[#176779] focus:outline-none"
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
            <div className="rounded-lg bg-[#F8FAFB] border border-[#CCD7DC] p-3 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value as any)}
                    className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-2 py-1.5 text-[#18282A]"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED_AMOUNT">Fixed Amount ({booking.currency})</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Discount Value</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={discountValue}
                    onChange={(e) => setDiscountValue(e.target.value)}
                    placeholder={discountType === "PERCENTAGE" ? "10" : "500"}
                    className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-2 py-1.5 text-[#18282A]"
                  />
                  {errors.discountValue && (
                    <p className="text-[10px] text-rose-600 mt-0.5">{errors.discountValue}</p>
                  )}
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">Reason for Discount</label>
                  <input
                    type="text"
                    value={discountReason}
                    onChange={(e) => setDiscountReason(e.target.value)}
                    placeholder="Loyal customer, VIP promotion, etc."
                    className="w-full text-xs rounded-lg border border-[#CCD7DC] bg-white px-2 py-1.5 text-[#18282A]"
                  />
                  {errors.discountReason && (
                    <p className="text-[10px] text-rose-600 mt-0.5">{errors.discountReason}</p>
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
