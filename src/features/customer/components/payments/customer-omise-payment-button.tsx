"use client";

import * as React from "react";
import { CreditCard, Loader2, AlertCircle, X, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OmiseCardForm, type OmiseCardFormRef } from "@/components/payment/omise-card-form";
import { useCreateCustomerOmiseChargeMutation } from "../../api/customer-api";
import { formatPrice } from "@/lib/utils";

interface CustomerOmisePaymentButtonProps {
  bookingId: string;
  amount: number;
  currency?: string;
  defaultOpen?: boolean;
  onPaymentSuccess?: () => void;
}

export function CustomerOmisePaymentButton({
  bookingId,
  amount,
  currency = "THB",
  defaultOpen = false,
  onPaymentSuccess,
}: CustomerOmisePaymentButtonProps) {
  const [isOpen, setIsOpen] = React.useState(defaultOpen);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const omiseFormRef = React.useRef<OmiseCardFormRef>(null);

  const [createCustomerOmiseCharge, { isLoading }] =
    useCreateCustomerOmiseChargeMutation();

  if (amount <= 0) return null;

  const isBusy = isSubmitting || isLoading;

  const handlePayWithOmise = async () => {
    if (isBusy) return;
    setErrorMsg(null);

    if (!omiseFormRef.current) {
      setErrorMsg("Card form is not ready. Please try again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const token = await omiseFormRef.current.tokenize();
      if (!token) {
        setErrorMsg("Please check your card details and try again.");
        setIsSubmitting(false);
        return;
      }

      const origin = typeof window !== "undefined" ? window.location.origin : "";
      const returnUrl = `${origin}/checkout/omise-return?bookingId=${encodeURIComponent(bookingId)}`;

      const res = await createCustomerOmiseCharge({
        bookingId,
        token,
        returnUrl,
      }).unwrap();

      const data = res?.data;
      if (data?.authorizeUri) {
        window.location.href = data.authorizeUri;
        return;
      }

      setIsOpen(false);
      onPaymentSuccess?.();
    } catch (err: unknown) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      setErrorMsg(
        apiErr?.data?.message ||
          apiErr?.message ||
          "Unable to process card payment. Please check your details and try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full sm:w-auto" data-testid="customer-omise-payment">
      {!isOpen ? (
        <Button
          type="button"
          onClick={() => {
            setErrorMsg(null);
            setIsOpen(true);
          }}
          className="h-9 rounded-full bg-[#176779] px-5 text-xs font-semibold text-white hover:bg-[#135664]"
          data-testid="omise-pay-now-btn"
        >
          <CreditCard className="mr-1.5 h-3.5 w-3.5" />
          Pay {formatPrice(amount, currency)} with Card
        </Button>
      ) : (
        <div
          className="mt-3 w-full rounded-xl border border-[#176779]/25 bg-white p-4 shadow-sm"
          data-testid="customer-omise-card-panel"
        >
          <div className="mb-3 flex items-center justify-between border-b border-[#EEF2F3] pb-2.5">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#176779]" />
              <span className="font-outfit text-xs font-bold text-[#18282A]">
                Omise Card Payment — {formatPrice(amount, currency)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              disabled={isBusy}
              className="rounded-md p-1 text-[#74818A] hover:bg-slate-100 hover:text-[#18282A]"
              aria-label="Close card payment form"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <OmiseCardForm ref={omiseFormRef} disabled={isBusy} />

          {errorMsg && (
            <div
              className="mt-3 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              role="alert"
            >
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] text-[#74818A]">
              <Lock className="h-3 w-3 text-emerald-600" />
              Secured by Omise
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsOpen(false)}
                disabled={isBusy}
                className="h-8 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handlePayWithOmise}
                disabled={isBusy}
                className="h-8 bg-[#176779] px-4 text-xs font-semibold text-white hover:bg-[#135664]"
                data-testid="omise-submit-charge-btn"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Processing…
                  </>
                ) : (
                  `Pay ${formatPrice(amount, currency)}`
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
