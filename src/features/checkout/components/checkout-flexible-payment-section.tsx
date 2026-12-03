"use client";

import React, { useEffect, useState } from "react";

export interface PublicCryptoAsset {
  symbol: string;
  name: string;
  network: string;
  walletAddress: string;
  qrCodeUrl?: string;
  instructions?: string;
  conversionRule: string;
  enabled: boolean;
}

export interface PublicPaymentMethodsConfig {
  minimumDepositPercentage: number;
  creditCardLinkMode: "AUTOMATIC" | "MANUAL";
  creditCardLink: { enabled: boolean; instructions: string };
  wise: {
    enabled: boolean;
    paymentLinkUrl?: string;
    accountHolderName?: string;
    supportedCurrency?: string;
    accountDetails?: string;
    instructions: string;
    proofRequired?: boolean;
    referenceRequired?: boolean;
  };
  revolut: {
    enabled: boolean;
    paymentLinkUrl?: string;
    accountHolderName?: string;
    supportedCurrency?: string;
    accountDetails?: string;
    instructions: string;
    proofRequired?: boolean;
    referenceRequired?: boolean;
  };
  crypto: {
    enabled: boolean;
    assets: PublicCryptoAsset[];
    exchangeInstructions: string;
    instructions: string;
    proofRequired?: boolean;
    referenceRequired?: boolean;
  };
}

interface CheckoutFlexiblePaymentSectionProps {
  selectedMethod: string;
  onSelectMethod: (method: string) => void;
  totalAmount: number;
  currency?: string;
  transactionReference: string;
  onTransactionReferenceChange: (val: string) => void;
  receiptUrl: string;
  onReceiptUrlChange: (val: string) => void;
}

const DEFAULT_CONFIG: PublicPaymentMethodsConfig = {
  minimumDepositPercentage: 50,
  creditCardLinkMode: "AUTOMATIC",
  creditCardLink: { enabled: true, instructions: "" },
  wise: { enabled: true, accountDetails: "", instructions: "", proofRequired: true },
  revolut: { enabled: true, accountDetails: "", instructions: "", proofRequired: true },
  crypto: {
    enabled: true,
    assets: [],
    exchangeInstructions: "",
    instructions: "",
    proofRequired: true,
  },
};

export function CheckoutFlexiblePaymentSection({
  selectedMethod,
  onSelectMethod,
  totalAmount,
  currency = "THB",
  transactionReference,
  onTransactionReferenceChange,
  receiptUrl,
  onReceiptUrlChange,
}: CheckoutFlexiblePaymentSectionProps) {
  const [config, setConfig] = useState<PublicPaymentMethodsConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
    fetch(`${apiBase}/public/payment-methods`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.data) {
          setConfig({ ...DEFAULT_CONFIG, ...json.data });
        }
      })
      .catch(() => {
        // Keep default 3-method structure if public config is temporarily unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  const minPct = config.minimumDepositPercentage ?? 50;
  const depositAmount = Math.round(((totalAmount * minPct) / 100) * 100) / 100;
  const remainingBalance = Math.max(0, Math.round((totalAmount - depositAmount) * 100) / 100);

  const isCreditCardLinkSelected = selectedMethod === "CREDIT_CARD_LINK";
  const isTransferSelected =
    selectedMethod === "WISE" || selectedMethod === "REVOLUT" || selectedMethod === "CRYPTO";

  return (
    <div className="space-y-2.5 pt-2">
      {/* Option 2: Pay Deposit By Secure Credit Card Link */}
      <div
        className={`rounded-xl border p-3 transition-colors ${
          isCreditCardLinkSelected
            ? "border-[#176779] bg-[#F2F9FA]"
            : "border-[#E5EAED] bg-white hover:border-[#C5D1D6]"
        }`}
      >
        <button
          type="button"
          role="radio"
          aria-checked={isCreditCardLinkSelected}
          onClick={() => onSelectMethod("CREDIT_CARD_LINK")}
          className="flex w-full items-center justify-between text-left"
        >
          <div>
            <div className="text-xs font-bold text-[#18282A]">
              Pay Deposit By Secure Credit Card Link
            </div>
            <div className="text-[11px] text-[#717171]">
              Minimum {minPct}% deposit —{" "}
              {config.creditCardLinkMode === "MANUAL"
                ? "Admin will send your secure payment link"
                : "Secure payment link generated for your deposit"}
            </div>
          </div>
          <span
            className={`h-4 w-4 rounded-full border-2 ${
              isCreditCardLinkSelected
                ? "border-[#176779] bg-[#176779]"
                : "border-[#C5D1D6]"
            }`}
          />
        </button>

        {isCreditCardLinkSelected && (
          <div className="mt-3 space-y-1.5 border-t border-[#D5E6EA] pt-2.5 text-xs text-[#18282A]">
            <div>
              Total: <strong>{currency} {totalAmount.toLocaleString()}</strong> | Required Deposit ({minPct}%):{" "}
              <strong>{currency} {depositAmount.toLocaleString()}</strong> | Remaining:{" "}
              <strong>{currency} {remainingBalance.toLocaleString()}</strong>
            </div>
            {config.creditCardLink?.instructions && (
              <p className="text-[11px] text-[#484848] whitespace-pre-line">
                {config.creditCardLink.instructions}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Option 3: Wise Revolut or Crypto Transfer (Combined) */}
      <div
        className={`rounded-xl border p-3 transition-colors ${
          isTransferSelected
            ? "border-[#176779] bg-[#F2F9FA]"
            : "border-[#E5EAED] bg-white hover:border-[#C5D1D6]"
        }`}
      >
        <button
          type="button"
          role="radio"
          aria-checked={isTransferSelected}
          onClick={() => onSelectMethod("WISE")}
          className="flex w-full items-center justify-between text-left"
        >
          <div>
            <div className="text-xs font-bold text-[#18282A]">
              Wise Revolut or Crypto Transfer
            </div>
            <div className="text-[11px] text-[#717171]">
              Full booking payment via Wise, Revolut, or Crypto
            </div>
          </div>
          <span
            className={`h-4 w-4 rounded-full border-2 ${
              isTransferSelected
                ? "border-[#176779] bg-[#176779]"
                : "border-[#C5D1D6]"
            }`}
          />
        </button>

        {isTransferSelected && (
          <div className="mt-3 border-t border-[#D5E6EA] pt-2.5 text-xs text-[#18282A]">
            Required Full Payment: <strong>{currency} {totalAmount.toLocaleString()}</strong>
          </div>
        )}
      </div>
    </div>
  );
}
