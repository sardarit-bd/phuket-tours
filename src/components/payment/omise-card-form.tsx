"use client";

import * as React from "react";
import { useState, forwardRef, useImperativeHandle } from "react";
import { Lock, CreditCard, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  VisaLogo,
  MastercardLogo,
  AmexLogo,
  UnionPayLogo,
  OmiseLogo,
} from "@/components/ui/payment-provider-logos";
import { createOmiseCardToken } from "@/lib/omise/omise-client";

export interface OmiseCardFormRef {
  tokenize: () => Promise<string>;
}

interface OmiseCardFormProps {
  disabled?: boolean;
  onValidationChange?: (isValid: boolean) => void;
}

export const OmiseCardForm = forwardRef<OmiseCardFormRef, OmiseCardFormProps>(
  ({ disabled = false }, ref) => {
    const [cardholderName, setCardholderName] = useState("");
    const [cardNumber, setCardNumber] = useState("");
    const [expiry, setExpiry] = useState("");
    const [cvv, setCvv] = useState("");
    const [localError, setLocalError] = useState<string | null>(null);

    // Format card number with spaces every 4 digits
    const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/\D/g, "").slice(0, 16);
      const formatted = raw.replace(/(\d{4})(?=\d)/g, "$1 ");
      setCardNumber(formatted);
      setLocalError(null);
    };

    // Format expiry date MM/YY
    const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      let raw = e.target.value.replace(/\D/g, "").slice(0, 4);
      if (raw.length >= 3) {
        raw = `${raw.slice(0, 2)}/${raw.slice(2)}`;
      }
      setExpiry(raw);
      setLocalError(null);
    };

    // Format CVV 3-4 digits
    const handleCvvChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/\D/g, "").slice(0, 4);
      setCvv(raw);
      setLocalError(null);
    };

    useImperativeHandle(ref, () => ({
      tokenize: async (): Promise<string> => {
        setLocalError(null);

        // Validation
        const trimmedName = cardholderName.trim();
        const rawNumber = cardNumber.replace(/\s+/g, "");
        const [rawMonth, rawYear] = expiry.split("/");
        const expMonth = Number(rawMonth);
        const expYear = rawYear ? Number(`20${rawYear.slice(-2)}`) : 0;
        const trimmedCvv = cvv.trim();

        if (!trimmedName) {
          const err = "Please enter the cardholder's name as printed on the card.";
          setLocalError(err);
          throw new Error(err);
        }

        if (rawNumber.length < 13 || rawNumber.length > 16) {
          const err = "Please enter a valid 16-digit card number.";
          setLocalError(err);
          throw new Error(err);
        }

        if (!expMonth || expMonth < 1 || expMonth > 12 || !expYear || expYear < new Date().getFullYear()) {
          const err = "Please enter a valid future expiration date (MM/YY).";
          setLocalError(err);
          throw new Error(err);
        }

        if (trimmedCvv.length < 3 || trimmedCvv.length > 4) {
          const err = "Please enter a valid 3 or 4 digit security code (CVV/CVC).";
          setLocalError(err);
          throw new Error(err);
        }

        try {
          const token = await createOmiseCardToken({
            name: trimmedName,
            number: rawNumber,
            expirationMonth: expMonth,
            expirationYear: expYear,
            securityCode: trimmedCvv,
          });
          return token;
        } catch (err: unknown) {
          const msg =
            (err as { message?: string })?.message || "Failed to securely verify card. Please try again.";
          setLocalError(msg);
          throw new Error(msg);
        }
      },
    }));

    return (
      <div className="space-y-4" data-testid="omise-card-form">
        {/* Header row with card badges */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-[#E5EAED]">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#18282A]">Card Information</span>
            <span className="rounded bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
              Instant Confirmation
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap" aria-label="Accepted card networks">
            <div className="h-5.5 px-1.5 rounded border border-[#E5EAED] bg-white flex items-center shadow-3xs" title="Visa">
              <VisaLogo className="h-2.5 w-auto" />
            </div>
            <div className="h-5.5 px-1.5 rounded border border-[#E5EAED] bg-white flex items-center shadow-3xs" title="Mastercard">
              <MastercardLogo className="h-3 w-auto" />
            </div>
            <div className="h-5.5 px-1 rounded border border-[#E5EAED] bg-white flex items-center shadow-3xs" title="American Express">
              <AmexLogo className="h-3 w-auto" />
            </div>
            <div className="h-5.5 px-1 rounded border border-[#E5EAED] bg-white flex items-center shadow-3xs" title="UnionPay">
              <UnionPayLogo className="h-3 w-auto" />
            </div>
          </div>
        </div>

        {localError && (
          <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>{localError}</span>
          </div>
        )}

        {/* Card inputs */}
        <div className="space-y-3">
          <div>
            <label htmlFor="omise-card-name" className="block text-xs font-semibold text-[#18282A] mb-1">
              Cardholder Name *
            </label>
            <Input
              id="omise-card-name"
              type="text"
              placeholder="e.g. JOHN DOE"
              value={cardholderName}
              disabled={disabled}
              onChange={(e) => {
                setCardholderName(e.target.value);
                setLocalError(null);
              }}
              className="h-9 text-xs border-[#E5EAED] rounded-xl uppercase focus-visible:ring-1 focus-visible:ring-[#176779]"
              data-testid="omise-card-name-input"
              autoComplete="cc-name"
            />
          </div>

          <div>
            <label htmlFor="omise-card-number" className="block text-xs font-semibold text-[#18282A] mb-1">
              Card Number *
            </label>
            <div className="relative">
              <Input
                id="omise-card-number"
                type="text"
                placeholder="1234 5678 9012 3456"
                value={cardNumber}
                disabled={disabled}
                onChange={handleCardNumberChange}
                maxLength={19}
                className="h-9 text-xs border-[#E5EAED] rounded-xl pr-9 focus-visible:ring-1 focus-visible:ring-[#176779] font-mono tracking-wider"
                data-testid="omise-card-number-input"
                autoComplete="cc-number"
              />
              <CreditCard className="absolute right-2.5 top-2.5 h-4 w-4 text-[#74818A] pointer-events-none" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="omise-card-expiry" className="block text-xs font-semibold text-[#18282A] mb-1">
                Expiry Date *
              </label>
              <Input
                id="omise-card-expiry"
                type="text"
                placeholder="MM/YY"
                value={expiry}
                disabled={disabled}
                onChange={handleExpiryChange}
                maxLength={5}
                className="h-9 text-xs border-[#E5EAED] rounded-xl text-center focus-visible:ring-1 focus-visible:ring-[#176779] font-mono"
                data-testid="omise-card-expiry-input"
                autoComplete="cc-exp"
              />
            </div>

            <div>
              <label htmlFor="omise-card-cvv" className="block text-xs font-semibold text-[#18282A] mb-1">
                Security Code (CVV) *
              </label>
              <div className="relative">
                <Input
                  id="omise-card-cvv"
                  type="password"
                  placeholder="123"
                  value={cvv}
                  disabled={disabled}
                  onChange={handleCvvChange}
                  maxLength={4}
                  className="h-9 text-xs border-[#E5EAED] rounded-xl text-center focus-visible:ring-1 focus-visible:ring-[#176779] font-mono"
                  data-testid="omise-card-cvv-input"
                  autoComplete="cc-csc"
                />
                <Lock className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-[#74818A] pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Security badge note */}
        <div className="flex items-center gap-2 pt-2 border-t border-[#E5EAED]/60 text-[11px] text-[#556972]">
          <Lock className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
          <span>Encrypted card processing powered by</span>
          <OmiseLogo className="h-4 w-auto shrink-0 ml-0.5" />
        </div>
      </div>
    );
  }
);

OmiseCardForm.displayName = "OmiseCardForm";
