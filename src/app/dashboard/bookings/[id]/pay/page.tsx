"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  Calendar,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  ArrowLeft,
  User,
  Mail,
  Receipt,
  Sparkles,
} from "lucide-react";
import {
  VisaLogo,
  MastercardLogo,
  AmexLogo,
  UnionPayLogo,
  OmiseLogo,
} from "@/components/ui/payment-provider-logos";
import { formatBookingRef } from "@/lib/format-booking-ref";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import {
  useGetCustomerBookingByIdQuery,
  useCreateCustomerOmiseChargeMutation,
} from "@/features/customer/api/customer-api";
import { OmiseCardForm, type OmiseCardFormRef } from "@/components/payment/omise-card-form";
import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser } from "@/features/auth/slices/auth-slice";

function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "N/A";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return "N/A";
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }).format(d);
  } catch {
    return dateStr;
  }
}

function parseContactFromNotes(rawNotes?: string | null): {
  name: string | null;
  email: string | null;
} {
  if (!rawNotes) return { name: null, email: null };
  const contactPart = rawNotes
    .split(" | ")
    .map((p) => p.trim())
    .find((p) => /^Contact:\s*/i.test(p));
  if (!contactPart) return { name: null, email: null };
  const text = contactPart.replace(/^Contact:\s*/i, "").trim();
  const match = text.match(/^(.*?)\s*\((.*?)\)$/);
  if (!match) return { name: text || null, email: null };
  const email = match[2].split(",")[0]?.trim() || null;
  return { name: match[1]?.trim() || null, email };
}

export default function CustomerBookingPayPage() {
  const params = useParams<{ id: string }>();
  const bookingId = params.id;
  const currentUser = useAppSelector(selectCurrentUser);

  const omiseCardFormRef = React.useRef<OmiseCardFormRef>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const {
    data: response,
    isLoading,
    error,
    refetch,
  } = useGetCustomerBookingByIdQuery(bookingId, {
    skip: !bookingId,
  });

  const [createCustomerOmiseCharge, { isLoading: isCharging }] =
    useCreateCustomerOmiseChargeMutation();

  const booking = response?.data;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl py-10" data-testid="customer-pay-loading">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-100 lg:col-span-5" />
          <div className="h-96 animate-pulse rounded-2xl bg-slate-100 lg:col-span-7" />
        </div>
      </div>
    );
  }

  if (error || !booking) {
    const notFound = (error as { status?: number })?.status === 404;
    return (
      <div
        className="mx-auto max-w-lg rounded-2xl border border-[#E5EAED] bg-white p-8 text-center shadow-xs"
        data-testid="customer-pay-error"
      >
        <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
        <h2 className="mt-3 font-outfit text-lg font-bold text-[#18282A]">
          {notFound ? "Booking Not Found" : "Unable to Load Payment Page"}
        </h2>
        <p className="mt-1 text-xs text-[#74818A]">
          {notFound
            ? "This booking does not exist or you do not have permission to pay for it."
            : "Please check your connection and try again."}
        </p>
        <div className="mt-5 flex items-center justify-center gap-3">
          <Link href="/dashboard/bookings">
            <Button size="sm" className="h-9 bg-[#176779] px-4 text-xs text-white hover:bg-[#135664]">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
              Back to My Bookings
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const currency = booking.currency || "THB";
  const isPaid = booking.paymentStatus === "PAID";
  const verifiedPaid = (booking.payments || [])
    .filter((p) => p.status === "VERIFIED" || p.status === "PAID")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const amountPaid =
    booking.paidAmount !== undefined
      ? booking.paidAmount
      : isPaid
      ? Math.max(booking.finalPrice, verifiedPaid)
      : verifiedPaid;
  const outstandingBalance =
    booking.outstandingBalance !== undefined
      ? booking.outstandingBalance
      : isPaid
      ? 0
      : Math.max(0, Math.round((booking.finalPrice - amountPaid) * 100) / 100);

  const isCancelled = booking.status === "CANCELLED" || booking.status === "FAILED";
  const canPay = !isPaid && !isCancelled && outstandingBalance > 0;
  const isBusy = isSubmitting || isCharging;

  const parsedContact = parseContactFromNotes(booking.notes);
  const travelerName = parsedContact.name || currentUser?.name || "Customer";
  const travelerEmail = parsedContact.email || currentUser?.email || "—";
  const tourImage =
    booking.service?.media?.[0]?.secureUrl || booking.service?.media?.[0]?.url || null;

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canPay || isBusy) return;
    setErrorMessage(null);

    if (!omiseCardFormRef.current) {
      setErrorMessage("Card form is not ready. Please try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const token = await omiseCardFormRef.current.tokenize();
      if (!token) {
        setErrorMessage("Please check your card details and try again.");
        setIsSubmitting(false);
        return;
      }

      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/checkout/omise-return?bookingId=${encodeURIComponent(booking.id)}`;

      const res = await createCustomerOmiseCharge({
        bookingId: booking.id,
        token,
        returnUrl,
      }).unwrap();

      if (res?.data?.authorizeUri) {
        window.location.href = res.data.authorizeUri;
        return;
      }

      setPaymentSuccess(true);
      await refetch();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      setErrorMessage(
        apiErr?.data?.message ||
          apiErr?.message ||
          "Unable to process card payment. Please check your card details and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6" data-testid="customer-booking-pay-page">
      {/* Top navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/dashboard/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#74818A] transition-colors hover:text-[#176779]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to My Bookings</span>
        </Link>
        <Link
          href={`/dashboard/bookings/${booking.id}`}
          className="text-xs font-medium text-[#176779] hover:underline"
        >
          View Full Booking Details
        </Link>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN — Tour Reservation */}
        <div className="space-y-4 lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[#E5EAED] bg-white shadow-xs">
            {tourImage && (
              <div className="relative aspect-[16/9] w-full bg-[#EEF4F5]">
                <Image
                  src={tourImage}
                  alt={booking.service?.name || "Tour Reservation"}
                  fill
                  className="object-cover"
                />
              </div>
            )}

            <div className="p-6 space-y-4">
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F8F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#176779]">
                  Tour Reservation
                </span>
                <h1 className="mt-2 font-outfit text-lg font-bold text-[#18282A]" data-testid="pay-tour-name">
                  {booking.service?.name || "Phuket Tour"}
                </h1>
                {booking.service?.description && (
                  <p className="mt-1 text-xs text-[#74818A] line-clamp-3">
                    {booking.service.description}
                  </p>
                )}
              </div>

              <dl className="space-y-2.5 border-t border-[#EEF2F3] pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-1.5 text-[#74818A]">
                    <Calendar className="h-3.5 w-3.5 text-[#176779]" />
                    <span>Travel Date</span>
                  </dt>
                  <dd className="font-semibold text-[#18282A]">
                    {formatDate(booking.availability?.date)}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-1.5 text-[#74818A]">
                    <User className="h-3.5 w-3.5 text-[#176779]" />
                    <span>Lead Traveler</span>
                  </dt>
                  <dd className="font-semibold text-[#18282A]">{travelerName}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-1.5 text-[#74818A]">
                    <Mail className="h-3.5 w-3.5 text-[#176779]" />
                    <span>Email</span>
                  </dt>
                  <dd className="font-medium text-[#18282A] truncate max-w-[200px]">
                    {travelerEmail}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="flex items-center gap-1.5 text-[#74818A]">
                    <Receipt className="h-3.5 w-3.5 text-[#176779]" />
                    <span>Booking Ref</span>
                  </dt>
                  <dd className="font-mono text-[11px] font-semibold text-[#18282A]">
                    {formatBookingRef((booking as { bookingNumber?: string | null }).bookingNumber, booking.id)}
                  </dd>
                </div>
              </dl>

              {/* Price Summary */}
              <div className="space-y-2 border-t border-[#EEF2F3] pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#74818A]">Agreed Booking Price</span>
                  <span className="font-semibold text-[#18282A]" data-testid="pay-agreed-price">
                    {formatPrice(booking.finalPrice, currency)}
                  </span>
                </div>
                {amountPaid > 0 && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#74818A]">Amount Already Paid</span>
                    <span className="font-semibold text-emerald-700" data-testid="pay-already-paid">
                      -{formatPrice(amountPaid, currency)}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between border-t border-[#EEF2F3] pt-2.5">
                  <span className="font-bold text-[#18282A]">Remaining Balance Due</span>
                  <span
                    className="font-outfit text-lg font-bold text-[#176779]"
                    data-testid="pay-remaining-balance"
                  >
                    {formatPrice(outstandingBalance, currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Guaranteed Secure Transaction */}
          <div className="rounded-2xl border border-[#E5EAED] bg-[#FAFCFD] p-4 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-bold text-[#18282A]">Guaranteed Secure Transaction</p>
              <p className="mt-0.5 text-[#74818A] leading-relaxed">
                Your card details are tokenized directly by Omise using 256-bit TLS encryption and
                3D Secure verification. We never store your card number.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN — Credit / Debit Card Payment (Omise Only) */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 shadow-xs">
            {paymentSuccess || isPaid || outstandingBalance <= 0 ? (
              <div className="py-8 text-center space-y-4" data-testid="pay-success-state">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200">
                  <CheckCircle2 className="h-7 w-7 text-emerald-600" />
                </div>
                <div>
                  <h2 className="font-outfit text-xl font-bold text-[#18282A]">
                    Payment Complete
                  </h2>
                  <p className="mt-1 text-xs text-[#74818A]">
                    This booking has been paid in full. No further payment is required.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2">
                  <Link href={`/dashboard/bookings/${booking.id}`}>
                    <Button className="h-9 rounded-full bg-[#176779] px-5 text-xs font-semibold text-white hover:bg-[#135664]">
                      View Booking Details
                    </Button>
                  </Link>
                  <Link href="/dashboard/bookings">
                    <Button variant="outline" className="h-9 rounded-full px-5 text-xs">
                      My Bookings
                    </Button>
                  </Link>
                </div>
              </div>
            ) : isCancelled ? (
              <div className="py-8 text-center space-y-3">
                <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
                <h2 className="font-outfit text-lg font-bold text-[#18282A]">
                  Booking Unavailable for Payment
                </h2>
                <p className="text-xs text-[#74818A]">
                  Cancelled or failed bookings cannot be paid. Please contact support or create a
                  new booking.
                </p>
              </div>
            ) : (
              <form onSubmit={handlePayNow} className="space-y-5">
                {/* Header & Supported Card Brands */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F3] pb-4">
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5 text-[#176779]" />
                    <h2 className="font-outfit text-base font-bold text-[#18282A]">
                      Credit / Debit Card Payment
                    </h2>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <VisaLogo className="h-5 w-auto" />
                    <MastercardLogo className="h-5 w-auto" />
                    <AmexLogo className="h-5 w-auto" />
                    <UnionPayLogo className="h-5 w-auto" />
                  </div>
                </div>

                {/* Instant Confirmation Badge */}
                <div className="flex items-center justify-between rounded-xl bg-[#F4FBFB] border border-[#176779]/15 px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#176779]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Instant Confirmation upon payment
                  </span>
                  <OmiseLogo className="h-4 w-auto" />
                </div>

                {/* Omise.js Card Tokenization Form */}
                <OmiseCardForm ref={omiseCardFormRef} disabled={isBusy} />

                {errorMessage && (
                  <div
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
                    role="alert"
                    data-testid="pay-error-alert"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isBusy}
                  className="h-11 w-full rounded-full bg-[#176779] text-sm font-semibold text-white shadow-xs hover:bg-[#135664]"
                  data-testid="dedicated-omise-pay-btn"
                >
                  {isBusy ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processing Secure Payment…
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 h-4 w-4" />
                      Pay {formatPrice(outstandingBalance, currency)}
                    </>
                  )}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
