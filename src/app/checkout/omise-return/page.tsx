"use client";

import * as React from "react";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  RefreshCw,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useGetCustomerBookingByIdQuery,
  useVerifyOmisePaymentMutation,
} from "@/features/customer/api/customer-api";
import { formatPrice } from "@/lib/utils";
import { BookingWhatsAppContactButton } from "@/features/whatsapp/components/booking-whatsapp-contact-button";
import { formatBookingRef } from "@/lib/format-booking-ref";

function OmiseReturnContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId") || "";
  const paymentId = searchParams.get("paymentId") || "";
  const statusParam = searchParams.get("status") || "";

  const [verifyStatus, setVerifyStatus] = useState<"verifying" | "success" | "failed">(
    statusParam === "verified" ? "success" : "verifying"
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    data: bookingRes,
    refetch: refetchBooking,
  } = useGetCustomerBookingByIdQuery(bookingId, {
    skip: !bookingId,
  });

  const [verifyOmisePayment] = useVerifyOmisePaymentMutation();

  const booking = bookingRes?.data;

  useEffect(() => {
    let isMounted = true;

    async function checkVerification() {
      if (statusParam === "verified") {
        setVerifyStatus("success");
        refetchBooking();
        return;
      }

      if (paymentId) {
        try {
          const res = await verifyOmisePayment({ paymentId }).unwrap();
          if (!isMounted) return;

          if (res?.data?.verified || res?.data?.status === "VERIFIED") {
            setVerifyStatus("success");
            refetchBooking();
          } else {
            setVerifyStatus("failed");
            setErrorMessage(res?.data?.message || "Card verification failed with your bank.");
          }
        } catch (err: unknown) {
          if (!isMounted) return;
          const msg =
            (err as { data?: { message?: string }; message?: string })?.data?.message ||
            (err as { message?: string })?.message ||
            "Unable to verify 3D Secure authentication with issuing bank.";
          setVerifyStatus("failed");
          setErrorMessage(msg);
        }
      } else {
        // If no paymentId provided, poll booking status to see if it is already confirmed
        refetchBooking().then((res) => {
          if (!isMounted) return;
          if (res?.data?.data?.paymentStatus === "PAID") {
            setVerifyStatus("success");
          } else {
            // Keep verifying or check once more
            setTimeout(() => {
              if (!isMounted) return;
              refetchBooking().then((secondRes) => {
                if (secondRes?.data?.data?.paymentStatus === "PAID") {
                  setVerifyStatus("success");
                } else {
                  setVerifyStatus("failed");
                  setErrorMessage("Payment status could not be verified automatically.");
                }
              });
            }, 3000);
          }
        });
      }
    }

    checkVerification();

    return () => {
      isMounted = false;
    };
  }, [paymentId, statusParam, verifyOmisePayment, refetchBooking]);

  return (
    <div className="min-h-screen bg-[#F8FAFB] py-12 px-4 sm:px-6 lg:px-8 flex flex-col justify-center items-center">
      <div className="w-full max-w-md">
        {verifyStatus === "verifying" && (
          <div className="rounded-2xl border border-[#E5EAED] bg-white p-8 text-center shadow-xs space-y-4">
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-[#176779]" />
            <h1 className="font-outfit text-xl font-bold text-[#18282A]">
              Verifying Payment with Bank...
            </h1>
            <p className="text-xs text-[#74818A] leading-relaxed">
              Please wait while we confirm your 3D Secure authorization with your card issuer.
            </p>
          </div>
        )}

        {verifyStatus === "success" && (
          <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-xs space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 border border-emerald-200">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            </div>
            <h1 className="font-outfit text-2xl font-bold text-[#18282A]">
              Payment Confirmed!
            </h1>
            <p className="text-xs text-[#74818A] leading-relaxed">
              Your tour reservation has been paid successfully. An official receipt and voucher have been dispatched to your email.
            </p>

            {booking && (
              <div className="rounded-xl bg-[#F8FAFB] border border-[#E5EAED] p-4 text-left text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#74818A]">Tour:</span>
                  <span className="font-semibold text-[#18282A]">{booking.service?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#74818A]">Total Paid:</span>
                  <span className="font-bold text-emerald-700">
                    {formatPrice(booking.finalPrice, booking.currency || "USD")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#74818A]">Status:</span>
                  <span className="font-bold text-emerald-700">PAID &amp; CONFIRMED</span>
                </div>
              </div>
            )}

            <div className="pt-2 space-y-2">
              {booking && (
                <BookingWhatsAppContactButton
                  bookingReference={formatBookingRef(
                    (booking as { bookingNumber?: string | null }).bookingNumber,
                    booking.id
                  )}
                  tourName={booking.service?.name || null}
                  tourDate={
                    booking.availability?.date
                      ? new Date(booking.availability.date).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        })
                      : null
                  }
                  className="w-full"
                />
              )}
              {bookingId && (
                <Link href={`/dashboard/bookings/${bookingId}`} className="block">
                  <Button className="w-full bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664]">
                    View Reservation Details
                    <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                  </Button>
                </Link>
              )}
              <Link href="/" className="block">
                <Button variant="outline" className="w-full border-[#E5EAED] text-xs font-medium text-[#18282A]">
                  <Home className="mr-1.5 h-3.5 w-3.5" />
                  Return to Home
                </Button>
              </Link>
            </div>
          </div>
        )}

        {verifyStatus === "failed" && (
          <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 border border-rose-200">
              <AlertCircle className="h-8 w-8 text-rose-600" />
            </div>
            <h1 className="font-outfit text-xl font-bold text-[#18282A]">
              Payment Verification Failed
            </h1>
            <p className="text-xs text-[#74818A] leading-relaxed">
              {errorMessage || "Your card issuer was unable to authorize the charge. You can try again or select another card."}
            </p>

            <div className="pt-2 space-y-2">
              <Button
                onClick={() => router.back()}
                className="w-full bg-[#176779] text-xs font-semibold text-white hover:bg-[#135664]"
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                Try Payment Again
              </Button>
              <Link href="/" className="block">
                <Button variant="outline" className="w-full border-[#E5EAED] text-xs font-medium text-[#18282A]">
                  Return to Homepage
                </Button>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OmiseReturnPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F8FAFB] flex flex-col items-center justify-center p-4">
          <Loader2 className="h-8 w-8 animate-spin text-[#176779]" />
          <p className="text-xs font-medium text-[#74818A] mt-2">Loading...</p>
        </div>
      }
    >
      <OmiseReturnContent />
    </Suspense>
  );
}
