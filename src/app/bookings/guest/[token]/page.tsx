"use client";

import * as React from "react";
import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  ArrowRight,
  Clock,
  User,
  Mail,
  Phone,
  Compass,
  AlertTriangle,
  HelpCircle,
  Users,
  BookmarkCheck,
} from "lucide-react";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
} from "@/components/TransferSnapshotCard";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import {
  useGetPublicGuestBookingQuery,
  useClaimGuestBookingMutation,
} from "@/features/customer/api/customer-api";
import { GuestBookingMessages } from "@/features/messages/components/guest-booking-messages";
import { useAppSelector } from "@/store/hooks";
import { selectCurrentUser, selectIsAuthenticated } from "@/features/auth/slices/auth-slice";

interface PageProps {
  params: Promise<{ token: string }>;
}

export default function GuestItineraryPage({ params }: PageProps) {
  const unwrappedParams = use(params);
  const token = unwrappedParams.token;
  const router = useRouter();

  const currentUser = useAppSelector(selectCurrentUser);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);

  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetPublicGuestBookingQuery(token, {
    skip: !token,
  });

  const [claimGuestBooking, { isLoading: isClaiming, isSuccess: isClaimSuccess }] =
    useClaimGuestBookingMutation();

  const [claimError, setClaimError] = React.useState<string | null>(null);

  const booking = response?.data;

  // 1. Loading State
  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center max-w-md w-full text-center">
          <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">Loading Itinerary...</h2>
          <p className="text-sm text-slate-500">
            Please wait while we verify your secure booking link.
          </p>
        </div>
      </div>
    );
  }

  // 2. Error / Expired / Invalid State
  if (isError || !booking) {
    const errorStatus = (error as any)?.status;
    const isExpired = errorStatus === 410;
    const isRevoked = errorStatus === 403;

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-12">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 max-w-lg w-full text-center">
          <div className="w-16 h-16 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-6">
            {isExpired ? (
              <Clock className="w-8 h-8" />
            ) : isRevoked ? (
              <AlertTriangle className="w-8 h-8" />
            ) : (
              <AlertCircle className="w-8 h-8" />
            )}
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">
            {isExpired
              ? "Access Link Expired"
              : isRevoked
                ? "Access Link Revoked"
                : "Booking Not Found"}
          </h2>
          <p className="text-slate-600 mb-6">
            {isExpired
              ? "This guest access link has expired after 30 days. For your security, please contact PhuketTours support to verify your reservation."
              : isRevoked
                ? "This guest access link has been revoked or claimed. If you believe this is in error, please reach out to our team."
                : "We could not find a booking matching this secure link. Please make sure the URL was copied completely from your confirmation email."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="outline" onClick={() => refetch()}>
              Retry Access
            </Button>
            <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
              <Link href="/contact">Contact Support</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const isPaid = booking.paymentStatus === "PAID";
  const guestEmail = booking.guest?.email?.toLowerCase();
  const userEmail = currentUser?.email?.toLowerCase();
  const canClaim = isAuthenticated && userEmail && guestEmail && userEmail === guestEmail;

  const handleClaim = async () => {
    try {
      setClaimError(null);
      await claimGuestBooking({ token }).unwrap();
      router.push(`/dashboard/bookings`);
    } catch (err: any) {
      setClaimError(err?.data?.message || "Failed to claim booking to your account.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Claim Account Banner for authenticated or unauthenticated users */}
        {isClaimSuccess ? (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
              <div>
                <p className="font-semibold text-emerald-900">Booking successfully claimed!</p>
                <p className="text-xs text-emerald-700">
                  This booking is now linked to your customer account.
                </p>
              </div>
            </div>
            <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700">
              <Link href="/dashboard/bookings">View In Dashboard</Link>
            </Button>
          </div>
        ) : canClaim ? (
          <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 text-emerald-700 rounded-xl">
                <BookmarkCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-sm">
                  Logged in as {currentUser?.email}
                </p>
                <p className="text-xs text-slate-600">
                  You can claim this guest booking directly into your account to manage it anytime.
                </p>
                {claimError && (
                  <p className="text-xs text-red-600 mt-1 font-medium">{claimError}</p>
                )}
              </div>
            </div>
            <Button
              onClick={handleClaim}
              disabled={isClaiming}
              className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
              size="sm"
            >
              {isClaiming ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Claiming...
                </>
              ) : (
                "Claim to My Account"
              )}
            </Button>
          </div>
        ) : !isAuthenticated ? (
          <div className="bg-slate-100 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white text-slate-700 rounded-xl border border-slate-200">
                <BookmarkCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-slate-900 text-sm">Want to track all your trips?</p>
                <p className="text-xs text-slate-600">
                  Create a free Phuket Tours account with <span className="font-medium">{booking.guest?.email}</span> to automatically link this reservation.
                </p>
              </div>
            </div>
            <Button asChild size="sm" variant="outline" className="shrink-0 bg-white">
              <Link href={`/sign-up?email=${encodeURIComponent(booking.guest?.email || "")}`}>
                Create Account
              </Link>
            </Button>
          </div>
        ) : null}

        {/* Top Header Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
                Secure Guest Access
              </span>
              <span className="text-xs text-slate-400 font-mono">
                Ref: #{booking.bookingReference.toUpperCase()}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {booking.service?.name}
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Provider: {booking.service?.providerName || "PhuketTours Official Partner"}
            </p>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1">
            <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
              Payment Status
            </div>
            <span
              className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                isPaid
                  ? "bg-emerald-100 text-emerald-800 border border-emerald-200"
                  : "bg-amber-100 text-amber-800 border border-amber-200"
              }`}
            >
              {isPaid ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1 text-emerald-600" /> Paid
                </>
              ) : (
                <>
                  <Clock className="w-3.5 h-3.5 mr-1 text-amber-600" /> Payment Required
                </>
              )}
            </span>
          </div>
        </div>

        {/* Main Grid: Details + Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Col: Tour Info & Guest Details */}
          <div className="lg:col-span-2 space-y-6">
            {/* Transfer / Meeting Point Snapshot */}
            {(() => {
              const guestTransferSnapshot = extractBookingTransferSnapshot((booking as any).metadata);
              return guestTransferSnapshot ? (
                <TransferSnapshotCard snapshot={guestTransferSnapshot} />
              ) : null;
            })()}

            {/* Tour & Schedule Information */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Compass className="w-4 h-4 text-emerald-600" /> Tour Details
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <div className="text-slate-500 text-xs flex items-center gap-1.5 mb-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" /> Travel Date
                  </div>
                  <div className="font-semibold text-slate-900">
                    {booking.travelDate
                      ? new Date(booking.travelDate).toLocaleDateString("en-US", {
                          weekday: "short",
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : "Date to be confirmed"}
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl">
                  <div className="text-slate-500 text-xs flex items-center gap-1.5 mb-1">
                    <Users className="w-3.5 h-3.5 text-slate-400" /> Tour Category
                  </div>
                  <div className="font-semibold text-slate-900 capitalize">
                    {booking.service?.type?.toLowerCase() || "Standard"}
                  </div>
                </div>
              </div>

              {booking.service?.description && (
                <div className="pt-2 text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                  {booking.service.description}
                </div>
              )}
            </div>

            {/* Guest Contact (Private) */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <User className="w-4 h-4 text-emerald-600" /> Guest Information
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center gap-3 text-slate-700">
                  <User className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="font-medium text-slate-900">{booking.guest?.name}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-700">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{booking.guest?.email}</span>
                </div>
                {booking.guest?.phone && (
                  <div className="flex items-center gap-3 text-slate-700">
                    <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                    <span>{booking.guest.phone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Need Assistance */}
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex items-start gap-4">
              <div className="w-10 h-10 bg-white rounded-xl border border-slate-200 flex items-center justify-center shrink-0 text-slate-600">
                <HelpCircle className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-900">Need Help or Modifications?</h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  To reschedule, add passengers, or cancel your booking, contact our Phuket support team with your booking reference #{booking.bookingReference.toUpperCase()}.
                </p>
                <Button asChild variant="link" className="text-emerald-700 p-0 h-auto text-xs font-semibold">
                  <Link href="/contact">Contact Support &rarr;</Link>
                </Button>
              </div>
            </div>
          </div>

          {/* Right Col: Price Breakdown & Payment Summary */}
          <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900">Payment Summary</h3>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Base Price</span>
                  <span>{formatPrice(booking.pricing.basePrice, booking.currency)}</span>
                </div>

                {booking.pricing.basePrice > booking.pricing.finalPrice && (
                  <div className="flex justify-between text-emerald-600">
                    <span>Discount</span>
                    <span>
                      -
                      {formatPrice(
                        booking.pricing.basePrice - booking.pricing.finalPrice,
                        booking.currency,
                      )}
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 flex justify-between font-bold text-slate-900">
                  <span>Total Amount</span>
                  <span>{formatPrice(booking.pricing.finalPrice, booking.currency)}</span>
                </div>

                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Amount Paid</span>
                  <span>{formatPrice(booking.pricing.totalPaid, booking.currency)}</span>
                </div>

                {booking.pricing.remainingBalance > 0 && (
                  <div className="flex justify-between text-amber-700 font-bold pt-2 border-t border-slate-100">
                    <span>Balance Due</span>
                    <span>
                      {formatPrice(booking.pricing.remainingBalance, booking.currency)}
                    </span>
                  </div>
                )}
              </div>

              {isPaid && (
                <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  Your booking is fully paid.
                </div>
              )}
            </div>

            {/* Safe Notice */}
            <div className="text-xs text-slate-400 text-center leading-relaxed px-2">
              <Lock className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
              Secure Guest Access. This page is encrypted and protected against unauthorized access.
            </div>
          </div>
        </div>

        {/* Phase 4: Guest Booking Messages */}
        <GuestBookingMessages token={token} />
      </div>
    </div>
  );
}
