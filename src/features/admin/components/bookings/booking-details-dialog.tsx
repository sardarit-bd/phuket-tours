"use client";

import { AddBookingPaymentDialog } from "./add-booking-payment-dialog";
import {
  AtvPricingSnapshotCard,
  type AtvPricingSnapshotData,
} from "@/features/tours/components/atv-pricing-snapshot-card";

import * as React from "react";
import { TourPackageSnapshotCard } from "@/features/bookings/components/tour-package-snapshot-card";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { TourPackagePricingSnapshot } from "@/features/tours/utils/tour-package-pricing";
import { formatTourDuration } from "@/features/tours/utils/format-tour-duration";
import {
  resolveBookingPackageType,
  BOOKING_PACKAGE_TYPE_LABELS,
} from "@/features/staff/utils/booking-package-type";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  BookingStatusBadge,
  FulfillmentStatusBadge,
  PaymentStatusBadge,
  BookingSourceBadge,
} from "./booking-status-badges";
import { DiscountApprovalStatusBadge } from "@/features/staff/components/bookings/discount-approval-status-badge";
import {
  useGetAdminBookingHistoryQuery,
  useGenerateStaffPaymentLinkMutation,
} from "../../api/admin-api";
import type { OperationalBookingRecord, BookingHistoryRecord } from "../../types/admin-bookings";
import { formatReportMoney, formatDate } from "../../utils/format";
import {
  Calendar,
  User,
  Phone,
  Mail,
  Compass,
  FileText,
  UserCheck,
  Clock,
  Users,
  CreditCard,
  DollarSign,
  AlertCircle,
  Briefcase,
  History,
  Tag,
  CheckCircle2,
  Pencil,
  Link as LinkIcon,
  Copy,
  Check,
  Share2,
  Loader2,
} from "lucide-react";

export interface BookingDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  booking: OperationalBookingRecord | null;
  onEditBooking?: (booking: OperationalBookingRecord) => void;
}

interface ParsedNotes {
  travelDate: string | null;
  guests: {
    adults: number;
    children: number;
    infants: number;
    rawText: string | null;
  };
  contact: {
    name: string | null;
    email: string | null;
    phone: string | null;
    rawText: string | null;
  };
  specialRequests: string | null;
}

function parseStructuredNotes(rawNotes?: string | null): ParsedNotes {
  const result: ParsedNotes = {
    travelDate: null,
    guests: {
      adults: 1,
      children: 0,
      infants: 0,
      rawText: null,
    },
    contact: {
      name: null,
      email: null,
      phone: null,
      rawText: null,
    },
    specialRequests: null,
  };

  if (!rawNotes || typeof rawNotes !== "string") {
    return result;
  }

  const parts = rawNotes.split(" | ");
  const customRequests: string[] = [];

  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    if (/^Travel Date:\s*/i.test(trimmed)) {
      result.travelDate = trimmed.replace(/^Travel Date:\s*/i, "").trim();
    } else if (/^Guests:\s*/i.test(trimmed)) {
      const guestText = trimmed.replace(/^Guests:\s*/i, "").trim();
      result.guests.rawText = guestText;

      const adultsMatch = guestText.match(/(\d+)\s*Adult/i);
      const childrenMatch = guestText.match(/(\d+)\s*Child/i);
      const infantsMatch = guestText.match(/(\d+)\s*Infant/i);

      if (adultsMatch) result.guests.adults = parseInt(adultsMatch[1], 10);
      if (childrenMatch) result.guests.children = parseInt(childrenMatch[1], 10);
      if (infantsMatch) result.guests.infants = parseInt(infantsMatch[1], 10);
    } else if (/^Contact:\s*/i.test(trimmed)) {
      const contactText = trimmed.replace(/^Contact:\s*/i, "").trim();
      result.contact.rawText = contactText;

      const contactMatch = contactText.match(/^(.*?)\s*\((.*?)\)$/);
      if (contactMatch) {
        result.contact.name = contactMatch[1].trim();
        const parenParts = contactMatch[2].split(",").map((s) => s.trim());
        result.contact.email = parenParts[0] || null;
        result.contact.phone = parenParts[1] || null;
      } else {
        result.contact.name = contactText;
      }
    } else if (/^Notes:\s*/i.test(trimmed)) {
      customRequests.push(trimmed.replace(/^Notes:\s*/i, "").trim());
    } else {
      customRequests.push(trimmed);
    }
  }

  if (customRequests.length > 0) {
    result.specialRequests = customRequests.join(" • ");
  }

  return result;
}

export function BookingDetailsDialog({
  isOpen,
  onClose,
  booking,
  onEditBooking,
}: BookingDetailsDialogProps) {
  const { data: historyResponse } = useGetAdminBookingHistoryQuery(
    { bookingId: booking?.id || "" },
    { skip: !isOpen || !booking?.id }
  );
  const [generatePaymentLink, { isLoading: isGeneratingLink }] = useGenerateStaffPaymentLinkMutation();

  const [generatedPaymentUrl, setGeneratedPaymentUrl] = React.useState<string | null>(null);
  const [paymentExpiry, setPaymentExpiry] = React.useState<string | null>(null);
  const [paymentLinkError, setPaymentLinkError] = React.useState<string | null>(null);
  const [isCopied, setIsCopied] = React.useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setGeneratedPaymentUrl(null);
      setPaymentExpiry(null);
      setPaymentLinkError(null);
      setIsCopied(false);
    }
  }, [isOpen, booking?.id]);

  if (!booking) return null;

  const handleGeneratePaymentLink = async () => {
    setPaymentLinkError(null);
    try {
      const res = await generatePaymentLink({ bookingId: booking.id }).unwrap();
      const linkData = (res as any)?.data || res;
      if (linkData?.paymentUrl) {
        setGeneratedPaymentUrl(linkData.paymentUrl);
        setPaymentExpiry(linkData.expiresAt || null);
      }
    } catch (err: any) {
      setPaymentLinkError(
        err?.data?.message || err?.message || "Failed to generate payment link"
      );
    }
  };

  const parsedNotes = parseStructuredNotes(booking.notes);

  const travelDateFormatted = booking.availability?.date
    ? new Date(booking.availability.date).toLocaleDateString("en-US", {
        weekday: "short",
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : parsedNotes.travelDate
    ? parsedNotes.travelDate
    : "Not specified";

  const createdAtFormatted = new Date(booking.createdAt).toLocaleDateString(
    "en-US",
    {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

  const rawFinalPrice = booking.finalPrice ?? booking.basePrice;
  const finalPriceNum =
    rawFinalPrice !== null && rawFinalPrice !== undefined && rawFinalPrice !== ""
      ? Number(rawFinalPrice)
      : null;
  const formattedFinalPrice = formatReportMoney(finalPriceNum, booking.currency);

  const basePriceNum =
    booking.basePrice !== null && booking.basePrice !== undefined && booking.basePrice !== ""
      ? Number(booking.basePrice)
      : null;
  const formattedBasePrice = formatReportMoney(basePriceNum, booking.currency);

  const totalGuests =
    parsedNotes.guests.adults +
    parsedNotes.guests.children +
    parsedNotes.guests.infants;

  const discountReq = booking.discountRequests?.[0];
  const auditTimeline = historyResponse?.data?.items || [];

  const isPaid = booking.paymentStatus === "PAID";
  const finalPriceVal = Number(booking.finalPrice ?? booking.basePrice ?? 0);
  const totalVerifiedPaid = (booking.payments || [])
    .filter((p: any) => p.status === "VERIFIED")
    .reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
  const totalPaidAmount = isPaid ? Math.max(finalPriceVal, totalVerifiedPaid) : totalVerifiedPaid;
  const remainingBalance = isPaid ? 0 : Math.max(0, Math.round((finalPriceVal - totalPaidAmount) * 100) / 100);

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Unified Booking Details"
      description={`Reference #${booking.id}`}
      size="lg"
    >
      <div className="space-y-6" data-testid="booking-details-dialog">
        {/* SECTION 1: Booking Overview & Status Highlights */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5EAED] bg-[#FAFCFC] p-4 sm:grid-cols-4">
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#74818A]">
              Booking Status
            </span>
            <div>
              <BookingStatusBadge status={booking.status} />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#74818A]">
              Payment Status
            </span>
            <div>
              <PaymentStatusBadge status={booking.paymentStatus} />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#74818A]">
              Fulfillment Status
            </span>
            <div>
              <FulfillmentStatusBadge status={booking.fulfillmentStatus} />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#74818A]">
              Booking Source
            </span>
            <div className="flex flex-col gap-1 items-start">
              <BookingSourceBadge source={booking.source || (booking.agentId ? "AGENT" : "DIRECT")} />
              {booking.requiresApproval && (
                <DiscountApprovalStatusBadge status="PENDING" />
              )}
            </div>
          </div>
        </div>

        {/* SECTION 2: Customer Information */}
        <div className="space-y-2.5">
          <h4 className="flex items-center gap-2 font-outfit text-xs font-bold uppercase tracking-wider text-[#18282A]">
            <User className="h-4 w-4 text-[#176779]" />
            1. Customer Information
          </h4>
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5EAED] bg-white p-3.5 sm:grid-cols-3 text-xs">
            <div>
              <span className="text-[#74818A] block">Lead Traveler:</span>
              <p className="font-semibold text-[#18282A] mt-0.5">
                {booking.customer?.name || parsedNotes.contact.name || "Unknown Customer"}
              </p>
            </div>
            <div>
              <span className="text-[#74818A] block">Email Address:</span>
              <p className="font-medium text-[#18282A] mt-0.5 flex items-center gap-1.5 truncate">
                <Mail className="h-3.5 w-3.5 text-[#74818A] shrink-0" />
                <span>{booking.customer?.email || parsedNotes.contact.email || "Not provided"}</span>
              </p>
            </div>
            <div>
              <span className="text-[#74818A] block">Phone Number:</span>
              <p className="font-medium text-[#18282A] mt-0.5 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-[#74818A] shrink-0" />
                <span>{booking.customer?.phone || parsedNotes.contact.phone || "Not provided"}</span>
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 3: Tour & Schedule Details */}
        <div className="space-y-2.5">
          <h4 className="flex items-center gap-2 font-outfit text-xs font-bold uppercase tracking-wider text-[#18282A]">
            <Compass className="h-4 w-4 text-[#176779]" />
            2. Tour & Schedule
          </h4>
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5EAED] bg-white p-3.5 sm:grid-cols-2 text-xs">
            <div>
              <span className="text-[#74818A] block">Tour Service:</span>
              <p className="font-semibold text-[#18282A] mt-0.5">
                {booking.service?.name}
              </p>
              <span className="text-[10px] text-[#96A4AB] uppercase font-bold">
                {booking.service?.type || "TOUR"}
              </span>
            </div>
            <div>
              <span className="text-[#74818A] block">Travel Date:</span>
              <p className="font-semibold text-[#18282A] mt-0.5 flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#176779]" />
                {travelDateFormatted}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 4: Guest Manifest */}
        <div className="space-y-2.5">
          <h4 className="flex items-center gap-2 font-outfit text-xs font-bold uppercase tracking-wider text-[#18282A]">
            <Users className="h-4 w-4 text-[#176779]" />
            3. Guest Manifest & Headcount
          </h4>
          <div className="rounded-xl border border-[#E5EAED] bg-white p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[#74818A] block">Total Guests:</span>
                <p className="font-bold text-sm text-[#18282A] mt-0.5">
                  {totalGuests} Guest{totalGuests > 1 ? "s" : ""}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {((booking as { packageQuantity?: number }).packageQuantity ?? 1) > 1 && (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E8F8F5] border border-[#176779]/30 px-2.5 py-1 text-[#176779] font-semibold">
                    {(booking as { packageQuantity?: number }).packageQuantity} Vehicles / Units
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-700">
                  <span className="font-semibold">{parsedNotes.guests.adults}</span> Adults
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-700">
                  <span className="font-semibold">{parsedNotes.guests.children}</span> Children
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1 text-slate-700">
                  <span className="font-semibold">{parsedNotes.guests.infants}</span> Infants
                </span>
              </div>
            </div>
            {parsedNotes.guests.rawText && (
              <p className="text-[11px] text-[#74818A] mt-2 border-t border-[#E5EAED] pt-2">
                Manifest text: {parsedNotes.guests.rawText}
              </p>
            )}
          </div>
        </div>

        {/* SECTION 5: Pricing, Discount & Approval Breakdown */}
        <div className="space-y-2.5">
          <h4 className="flex items-center gap-2 font-outfit text-xs font-bold uppercase tracking-wider text-[#18282A]">
            <DollarSign className="h-4 w-4 text-[#176779]" />
            4. Pricing & Discount Breakdown
          </h4>
          <div className="rounded-xl border border-[#E5EAED] bg-white p-3.5 text-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <span className="text-[#74818A] block">Standard Base Price:</span>
                <p className="font-semibold text-[#18282A] mt-0.5" data-testid="admin-detail-standard-price">
                  {formattedBasePrice}
                </p>
              </div>

              {/* Requested Discount */}
              <div>
                <span className="text-[#74818A] block">Requested Discount:</span>
                {discountReq ? (
                  <div className="mt-0.5">
                    <p className="font-semibold text-amber-800" data-testid="admin-detail-requested-discount">
                      {discountReq.discountType === "PERCENTAGE"
                        ? `${discountReq.discountValue}% (${formatReportMoney(Number(discountReq.discountAmount), booking.currency)})`
                        : formatReportMoney(Number(discountReq.discountAmount), booking.currency)}
                    </p>
                    <span className="text-[10px] text-[#74818A]">Status: {discountReq.status}</span>
                  </div>
                ) : (
                  <p className="font-medium text-[#96A4AB] mt-0.5">None</p>
                )}
              </div>

              {/* Approved Discount */}
              <div>
                <span className="text-[#74818A] block">Approved Discount:</span>
                {discountReq && discountReq.status === "APPROVED" ? (
                  <div className="mt-0.5">
                    <p className="font-bold text-emerald-700" data-testid="admin-detail-approved-discount">
                      {(() => {
                        const approvedAmount =
                          discountReq.approvedDiscountAmount !== null && discountReq.approvedDiscountAmount !== undefined
                            ? Number(discountReq.approvedDiscountAmount)
                            : Number(discountReq.discountAmount);
                        const basePriceVal = Number(booking.basePrice) || 0;
                        if (discountReq.discountType === "PERCENTAGE" && basePriceVal > 0) {
                          const computedPct = Math.round((approvedAmount / basePriceVal) * 10000) / 100;
                          return `${computedPct}% (${formatReportMoney(approvedAmount, booking.currency)})`;
                        }
                        return formatReportMoney(approvedAmount, booking.currency);
                      })()}
                    </p>
                    <span className="text-[10px] font-semibold text-emerald-700">APPROVED</span>
                  </div>
                ) : discountReq && discountReq.status === "REJECTED" ? (
                  <div className="mt-0.5">
                    <p className="font-semibold text-rose-600">0.00 (Declined)</p>
                    <span className="text-[10px] text-rose-600 font-medium">REJECTED</span>
                  </div>
                ) : discountReq ? (
                  <div className="mt-0.5">
                    <p className="font-medium text-amber-700 italic">Pending Review</p>
                  </div>
                ) : (
                  <p className="font-medium text-[#96A4AB] mt-0.5">None (Standard Rate)</p>
                )}
              </div>

              {/* Final Payable Amount */}
              <div>
                <span className="text-[#74818A] block font-semibold">Final Payable Amount:</span>
                <p className="font-bold text-sm text-[#18282A] mt-0.5" data-testid="admin-detail-final-price">
                  {formattedFinalPrice}
                </p>
              </div>
            </div>

            {discountReq?.reason && (
              <div className="rounded-lg bg-amber-50/70 border border-amber-200 p-2.5 text-[11px]">
                <span className="font-semibold text-amber-900 block">Staff Justification / Reason:</span>
                <p className="text-amber-800 mt-0.5 whitespace-pre-wrap">{discountReq.reason}</p>
                {discountReq.adminNotes && (
                  <div className="mt-2 border-t border-amber-200/60 pt-1.5">
                    <span className="font-semibold text-amber-900">Admin Review Notes:</span>
                    <p className="text-amber-800 mt-0.5">{discountReq.adminNotes}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* SECTION 6: Creator & Assignment Attribution */}
        <div className="space-y-2.5">
          <h4 className="flex items-center gap-2 font-outfit text-xs font-bold uppercase tracking-wider text-[#18282A]">
            <Briefcase className="h-4 w-4 text-[#176779]" />
            5. Creator & Assignment Attribution
          </h4>
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5EAED] bg-white p-3.5 sm:grid-cols-3 text-xs">
            <div>
              <span className="text-[#74818A] block">Booking Creator:</span>
              <div className="mt-0.5">
                <p className="font-semibold text-[#18282A]">
                  {booking.createdBy?.name ||
                    (booking.source === "CUSTOMER"
                      ? booking.customer?.name || "Customer"
                      : "System / Direct")}
                </p>
                {booking.createdBy?.role && (
                  <span className="inline-block text-[10px] uppercase font-bold text-[#176779] bg-[#E8F8F5] px-1.5 py-0.2 rounded mt-0.5">
                    {booking.createdBy.role}
                  </span>
                )}
              </div>
            </div>
            <div>
              <span className="text-[#74818A] block">Originating Agent:</span>
              {booking.agent ? (
                <div className="mt-0.5">
                  <p className="font-semibold text-[#18282A]">{booking.agent.name}</p>
                  <p className="text-[11px] text-purple-700 font-medium">
                    {booking.agent.agentProfile?.agencyName || "Independent Agent"}
                  </p>
                </div>
              ) : (
                <p className="font-medium text-[#96A4AB] italic mt-0.5">No Agent (Direct)</p>
              )}
            </div>
            <div>
              <span className="text-[#74818A] block">Assigned Operational Staff:</span>
              <div className="mt-0.5 flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-[#176779]" />
                <span className="font-semibold text-[#18282A]">
                  {booking.assignedStaff?.name || "Unassigned"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 7: Payment & Invoice History */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 font-outfit text-xs font-bold uppercase tracking-wider text-[#18282A]">
              <CreditCard className="h-4 w-4 text-[#176779]" />
              6. Payment Records & Invoicing
            </h4>
            {remainingBalance > 0 && (
              <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full" data-testid="admin-detail-remaining-badge">
                Balance Due: {formatReportMoney(remainingBalance, booking.currency)}
              </span>
            )}
          </div>
          <div className="rounded-xl border border-[#E5EAED] bg-white p-3.5 text-xs space-y-3">
            {/* Historical Sirey Elephants Pricing Snapshot (if present) */}
            {(() => {
              const snap = (
                booking as {
                  metadata?: {
                    sireyElephantsSnapshot?: {
                      currency?: string;
                      programName: string;
                      programDuration?: string;
                      adultQuantity: number;
                      adultPrice: number;
                      adultSubtotal: number;
                      childQuantity: number;
                      childPrice: number;
                      childSubtotal: number;
                      infantQuantity: number;
                      photographySelected: boolean;
                      photographyPrice: number;
                      subtotal: number;
                    };
                  };
                }
              )?.metadata?.sireyElephantsSnapshot;
              if (!snap) return null;
              const cur = snap.currency || booking.currency || "THB";
              return (
                <div
                  data-testid="admin-sirey-pricing-snapshot"
                  className="rounded-lg border border-[#E5EAED] bg-[#F8FAFC] p-3 space-y-1.5"
                >
                  <div className="font-bold text-[#176779]">
                    {snap.programName}
                    {snap.programDuration ? ` (${formatTourDuration(snap.programDuration)})` : ""}
                  </div>
                  <div className="flex justify-between">
                    <span>Adults ({snap.adultQuantity} × {formatReportMoney(snap.adultPrice, cur)})</span>
                    <span className="font-semibold">{formatReportMoney(snap.adultSubtotal, cur)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Children ({snap.childQuantity} × {formatReportMoney(snap.childPrice, cur)})</span>
                    <span className="font-semibold">{formatReportMoney(snap.childSubtotal, cur)}</span>
                  </div>
                  {snap.infantQuantity > 0 && (
                    <div className="flex justify-between">
                      <span>Infants ({snap.infantQuantity} · 0–3 yrs)</span>
                      <span className="font-semibold text-emerald-700">Free</span>
                    </div>
                  )}
                  {snap.photographySelected && (
                    <div className="flex justify-between">
                      <span>Optional Photography Service</span>
                      <span className="font-semibold">{formatReportMoney(snap.photographyPrice, cur)}</span>
                    </div>
                  )}
                </div>
              );
            })()}
            {/* Historical AquaThrill Pricing Snapshot (if present) */}
            {(() => {
              const snap = (
                booking as {
                  metadata?: {
                    aquaThrillSnapshot?: {
                      currency?: string;
                      durationLabel: string;
                      boatModel: string;
                      boatLengthFt: number;
                      passengers: number;
                      maxPassengers: number;
                      maxWeightKg?: number;
                      sellingPrice: number;
                      discountedPrice?: number | null;
                      discountAmount?: number;
                      effectiveBoatPrice: number;
                      transferType: string;
                      transferRuleLabel?: string | null;
                      pickupArea?: string | null;
                      transferSurcharge: number;
                      subtotal: number;
                    };
                  };
                }
              )?.metadata?.aquaThrillSnapshot;
              if (!snap) return null;
              const cur = snap.currency || booking.currency || "THB";
              return (
                <div
                  data-testid="admin-aquathrill-pricing-snapshot"
                  className="rounded-lg border border-[#E5EAED] bg-[#F8FAFC] p-3 space-y-1.5"
                >
                  <div className="font-bold text-[#176779]">
                    {snap.boatModel} ({snap.boatLengthFt} FT) — {formatTourDuration(snap.durationLabel)}
                  </div>
                  <div className="flex justify-between">
                    <span>
                      Passengers ({snap.passengers} / {snap.maxPassengers} max
                      {snap.maxWeightKg ? ` · ${snap.maxWeightKg} KG max` : ""})
                    </span>
                    <span className="font-semibold">
                      {formatReportMoney(snap.sellingPrice, cur)}
                    </span>
                  </div>
                  {snap.discountAmount && snap.discountAmount > 0 ? (
                    <div className="flex justify-between text-emerald-700">
                      <span>Discount</span>
                      <span className="font-semibold">
                        -{formatReportMoney(snap.discountAmount, cur)}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex justify-between">
                    <span>
                      Transfer:{" "}
                      {snap.transferType === "SELF_TRANSFER"
                        ? "Self-transfer to the pier"
                        : `${snap.pickupArea || "Hotel Transfer"}${snap.transferRuleLabel ? ` (${snap.transferRuleLabel})` : ""}`}
                    </span>
                    <span className="font-semibold">
                      {snap.transferSurcharge > 0
                        ? formatReportMoney(snap.transferSurcharge, cur)
                        : "Complimentary / Included"}
                    </span>
                  </div>
                </div>
              );
            })()}
            {/* Transfer Arrangement Snapshot (No Transfer Required / Hotel Pickup / Private Transfer) */}
            {(() => {
              const transferSnap = extractBookingTransferSnapshot(
                (booking as { metadata?: unknown }).metadata
              );
              if (!transferSnap) return null;
              const lastTransferAmend = extractLastTransferAmendment(
                (booking as { metadata?: unknown }).metadata
              );
              return (
                <TransferSnapshotCard
                  snapshot={transferSnap}
                  lastAmendment={lastTransferAmend}
                  compact
                />
              );
            })()}
            {/* Historical TOUR_PACKAGE Pricing Snapshot (if present) */}
            {(() => {
              const snap = (
                booking as {
                  metadata?: {
                    tourPackageSnapshot?: TourPackagePricingSnapshot;
                  };
                }
              )?.metadata?.tourPackageSnapshot;
              if (!snap) return null;
              return (
                <TourPackageSnapshotCard
                  snapshot={snap}
                  fallbackPackageName={booking.service?.name}
                />
              );
            })()}
            {/* Historical Jet Ski Multi-Model Breakdown (if present) */}
            {(() => {
              const items = (
                booking as {
                  metadata?: {
                    packageItems?: Array<{
                      packageId: string;
                      name: string;
                      unitPrice: number;
                      quantity: number;
                      riders: number;
                      maxWeightKg?: number;
                      subtotal: number;
                    }>;
                  };
                }
              )?.metadata?.packageItems;
              if (!Array.isArray(items) || items.length === 0) return null;
              const cur = booking.currency || "THB";
              const totalUnits = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
              const totalRiders = items.reduce((s, i) => s + Number(i.riders || 0), 0);
              return (
                <div
                  data-testid="admin-jetski-package-items"
                  className="rounded-lg border border-[#E5EAED] bg-[#F8FAFC] p-3 space-y-1.5"
                >
                  <div className="font-bold text-[#176779]">
                    Jet Ski Models ({totalUnits} unit{totalUnits > 1 ? "s" : ""} · {totalRiders} rider{totalRiders > 1 ? "s" : ""})
                  </div>
                  {items.map((item, idx) => (
                    <div key={item.packageId || idx} className="flex justify-between gap-2">
                      <span>
                        {item.name} ({item.quantity} × {formatReportMoney(item.unitPrice, cur)} · {item.riders} rider{item.riders > 1 ? "s" : ""}{item.maxWeightKg ? ` · Max ${item.maxWeightKg} kg` : ""})
                      </span>
                      <span className="font-semibold shrink-0">
                        {formatReportMoney(item.subtotal, cur)}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}
            {/* Historical ATV Pricing Snapshot (if present) */}
            {(() => {
              const snap = (
                booking as {
                  metadata?: {
                    atvPricingSnapshot?: {
                      currency?: string;
                      atvQuantity: number;
                      atvCharterPrice: number;
                      adultQuantity: number;
                      adultPrice: number;
                      childQuantity: number;
                      childPrice: number;
                      atvSubtotal: number;
                      adultSubtotal: number;
                      childSubtotal: number;
                      subtotal: number;
                    };
                  };
                }
              )?.metadata?.atvPricingSnapshot;
              if (!snap) return null;
              const cur = snap.currency || booking.currency || "THB";
              return (
                <div
                  data-testid="admin-atv-pricing-snapshot"
                  className="rounded-lg border border-[#E5EAED] bg-[#F8FAFC] p-3 space-y-1.5"
                >
                  <div className="font-bold text-[#176779]">
                    ATV Booking Breakdown ({snap.atvQuantity} ATV)
                  </div>
                  <div className="flex justify-between">
                    <span>ATV Charter ({snap.atvQuantity} × {formatReportMoney(snap.atvCharterPrice, cur)})</span>
                    <span className="font-semibold">{formatReportMoney(snap.atvSubtotal, cur)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Adults ({snap.adultQuantity} × {formatReportMoney(snap.adultPrice, cur)})</span>
                    <span className="font-semibold">{formatReportMoney(snap.adultSubtotal, cur)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Children ({snap.childQuantity} × {formatReportMoney(snap.childPrice, cur)})</span>
                    <span className="font-semibold">{formatReportMoney(snap.childSubtotal, cur)}</span>
                  </div>
                </div>
              );
            })()}
            {/* Historical Buggy Pricing Snapshot (if present) */}
            {(() => {
              const snap = (
                booking as {
                  metadata?: {
                    buggyPricingSnapshot?: {
                      currency?: string;
                      buggyQuantity: number;
                      riderQuantity: number;
                      riderPrice: number;
                      adultPassengerQuantity: number;
                      adultPassengerPrice: number;
                      childPassengerQuantity: number;
                      childPassengerPrice: number;
                      riderSubtotal: number;
                      adultPassengerSubtotal: number;
                      childPassengerSubtotal: number;
                      subtotal: number;
                    };
                  };
                }
              )?.metadata?.buggyPricingSnapshot;
              if (!snap) return null;
              const cur = snap.currency || booking.currency || "THB";
              return (
                <div
                  data-testid="admin-buggy-pricing-snapshot"
                  className="rounded-lg border border-[#E5EAED] bg-[#F8FAFC] p-3 space-y-1.5"
                >
                  <div className="font-bold text-[#176779]">
                    Buggy Booking Breakdown ({snap.buggyQuantity} Buggy)
                  </div>
                  <div className="flex justify-between">
                    <span>Riders ({snap.riderQuantity} × {formatReportMoney(snap.riderPrice, cur)})</span>
                    <span className="font-semibold">{formatReportMoney(snap.riderSubtotal, cur)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Adult Passengers ({snap.adultPassengerQuantity} × {formatReportMoney(snap.adultPassengerPrice, cur)})</span>
                    <span className="font-semibold">{formatReportMoney(snap.adultPassengerSubtotal, cur)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Child Passengers ({snap.childPassengerQuantity} × {formatReportMoney(snap.childPassengerPrice, cur)})</span>
                    <span className="font-semibold">{formatReportMoney(snap.childPassengerSubtotal, cur)}</span>
                  </div>
                </div>
              );
            })()}
            {/* Financial summary overview */}
            <div className="grid grid-cols-3 gap-2 pb-2.5 border-b border-[#E5EAED] text-xs">
              <div>
                <span className="text-[#74818A] block text-[11px]">Total Price:</span>
                <span className="font-semibold text-[#18282A]">
                  {formatReportMoney(finalPriceVal, booking.currency)}
                </span>
              </div>
              <div>
                <span className="text-[#74818A] block text-[11px]">Total Paid (Verified):</span>
                <span className="font-semibold text-emerald-700">
                  {formatReportMoney(totalPaidAmount, booking.currency)}
                </span>
              </div>
              <div>
                <span className="text-[#74818A] block text-[11px]">Outstanding Due:</span>
                <span className={`font-bold ${remainingBalance > 0 ? "text-amber-800" : "text-emerald-700"}`}>
                  {formatReportMoney(remainingBalance, booking.currency)}
                </span>
              </div>
            </div>

            {/* Existing Payment Transactions */}
            <AtvPricingSnapshotCard
              snapshot={
                (booking as { metadata?: { atvPricingSnapshot?: AtvPricingSnapshotData } })
                  .metadata?.atvPricingSnapshot
              }
              fallbackCurrency={booking.currency || "THB"}
            />
            <div className="flex justify-end pb-1">
              <AddBookingPaymentDialog
                bookingId={booking.id}
                currency={booking.currency || "THB"}
                role="admin"
              />
            </div>
            {booking.payments && booking.payments.length > 0 ? (
              <div className="divide-y divide-[#E5EAED]">
                {booking.payments.map((p) => (
                  <div key={p.id} className="py-2 first:pt-0 last:pb-0 flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-[#18282A]">{p.method} Payment</span>
                      {p.reference && (
                        <p className="text-[11px] font-mono text-[#74818A]">Ref: {p.reference}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-[#18282A]">
                        {formatReportMoney(Number(p.amount), p.currency)}
                      </span>
                      <p className="text-[10px] text-emerald-700 font-semibold">{p.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[#74818A] italic">No payment transactions recorded yet.</p>
            )}

            {/* Incremental Payment Link Generation / Copy Card */}
            {remainingBalance > 0 && (
              <div className="pt-2 border-t border-[#E5EAED]">
                {generatedPaymentUrl ? (
                  <div className="rounded-lg border border-[#176779]/30 bg-[#F0F7F8] p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-[#176779]">
                        <LinkIcon className="h-4 w-4" />
                        <span>Customer Payment Link</span>
                      </div>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-medium">
                        Active ({formatReportMoney(remainingBalance, booking.currency)})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        readOnly
                        value={generatedPaymentUrl}
                        className="flex-1 text-xs bg-white border border-[#CCD7DC] rounded-lg px-2.5 py-1 text-[#18282A] font-mono h-8 focus:outline-none"
                        data-testid="detail-payment-url-input"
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
                        data-testid="detail-copy-link-btn"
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
                          `Hello ${booking.customer?.name || "Customer"}, here is your payment link for booking #${booking.id.slice(0, 8)} (${formatReportMoney(
                            remainingBalance,
                            booking.currency
                          )}): ${generatedPaymentUrl}`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center h-8 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium shrink-0"
                        data-testid="detail-whatsapp-btn"
                      >
                        <Share2 className="h-3.5 w-3.5 mr-1" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between bg-amber-50/60 border border-amber-200/80 rounded-lg p-2.5">
                    <span className="text-xs text-amber-900 font-medium">
                      Outstanding balance of {formatReportMoney(remainingBalance, booking.currency)}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleGeneratePaymentLink}
                      disabled={isGeneratingLink}
                      className="bg-[#176779] hover:bg-[#135664] text-white text-xs px-2.5 h-7 font-medium inline-flex items-center gap-1 cursor-pointer"
                      data-testid="detail-generate-payment-link-btn"
                    >
                      {isGeneratingLink ? (
                        <>
                          <Loader2 className="h-3 w-3 animate-spin" />
                          <span>Generating...</span>
                        </>
                      ) : (
                        <>
                          <LinkIcon className="h-3 w-3" />
                          <span>Generate Payment Link</span>
                        </>
                      )}
                    </Button>
                  </div>
                )}
                {paymentLinkError && (
                  <p className="text-[11px] text-rose-600 mt-1">{paymentLinkError}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* SECTION 8: Special Requests & Staff Notes */}
        {(parsedNotes.specialRequests || booking.internalNotes || booking.notes) && (
          <div className="space-y-2.5">
            <h4 className="flex items-center gap-2 font-outfit text-xs font-bold uppercase tracking-wider text-[#18282A]">
              <FileText className="h-4 w-4 text-[#176779]" />
              7. Special Requests & Notes
            </h4>
            <div className="space-y-2 rounded-xl border border-[#E5EAED] bg-[#FAFCFC] p-3.5 text-xs">
              {parsedNotes.specialRequests && (
                <div>
                  <span className="font-semibold text-[#18282A]">Client Special Requests:</span>
                  <p className="mt-0.5 text-[#556972] whitespace-pre-wrap">
                    {parsedNotes.specialRequests}
                  </p>
                </div>
              )}
              {booking.notes && !parsedNotes.specialRequests && (
                <div>
                  <span className="font-semibold text-[#18282A]">Customer Notes:</span>
                  <p className="mt-0.5 text-[#556972] whitespace-pre-wrap">
                    {booking.notes}
                  </p>
                </div>
              )}
              {booking.internalNotes && (
                <div className="border-t border-[#E5EAED] pt-2">
                  <span className="font-semibold text-[#18282A]">Internal Operational Notes:</span>
                  <p className="mt-0.5 text-[#556972] whitespace-pre-wrap">
                    {booking.internalNotes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* SECTION 9: Booking Audit Timeline */}
        <div className="space-y-2.5">
          <h4 className="flex items-center gap-2 font-outfit text-xs font-bold uppercase tracking-wider text-[#18282A]">
            <History className="h-4 w-4 text-[#176779]" />
            8. Audit & Activity Timeline
          </h4>
          <div className="rounded-xl border border-[#E5EAED] bg-white p-3.5 text-xs max-h-48 overflow-y-auto">
            {auditTimeline.length > 0 ? (
              <div className="space-y-2.5">
                {auditTimeline.map((item: BookingHistoryRecord) => (
                  <div key={item.id} className="flex items-start gap-2.5 text-[11px]">
                    <div className="mt-0.5 h-2 w-2 rounded-full bg-[#176779] shrink-0" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-[#18282A]">{item.action}</span>
                        <span className="text-[#96A4AB]">{formatDate(item.createdAt)}</span>
                      </div>
                      <p className="text-[#74818A]">
                        By: <span className="font-medium text-[#18282A]">{item.actorName || "System"}</span> (
                        {item.actorRole})
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-3 text-[#96A4AB]">
                <Clock className="h-4 w-4 mx-auto mb-1 opacity-70" />
                <span>No audit events logged yet.</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between border-t border-[#E5EAED] pt-4">
          <div>
            {onEditBooking && (
              <Button
                type="button"
                onClick={() => {
                  onClose();
                  onEditBooking(booking);
                }}
                className="bg-[#176779] hover:bg-[#135564] text-white text-xs px-3.5"
                data-testid="booking-details-edit-button"
              >
                <Pencil className="h-3.5 w-3.5 mr-1.5" />
                Edit Booking
              </Button>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="text-xs px-4"
          >
            Close
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
