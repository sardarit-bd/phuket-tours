"use client";

import React, { useEffect, useState } from "react";
import type { PublicPaymentMethodsConfig } from "./checkout-flexible-payment-section";

const WISE_PAYMENT_URL = "https://wise.com/pay/me/carls96";
const REVOLUT_PAYMENT_URL = "https://revolut.me/qbictravel";

interface OrderReceivedInstructionsSectionProps {
  bookingId: string;
  bookingReference: string;
  bookingDate?: string | null;
  customerEmail?: string | null;
  customerName?: string | null;
  tourTitle?: string | null;
  totalAmount: number;
  currency?: string;
  paymentMethod?: string;
  paymentLinkUrl?: string | null;
}

export function OrderReceivedInstructionsSection({
  bookingReference,
  bookingDate,
  customerEmail,
  customerName,
  tourTitle,
  totalAmount,
  currency = "THB",
  paymentMethod = "",
  paymentLinkUrl,
}: OrderReceivedInstructionsSectionProps) {
  const [config, setConfig] = useState<PublicPaymentMethodsConfig | null>(null);

  useEffect(() => {
    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
    fetch(`${apiBase}/public/payment-methods`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.data) {
          setConfig(json.data as PublicPaymentMethodsConfig);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isCreditCardLink = paymentMethod === "CREDIT_CARD_LINK";
  const isTransfer =
    paymentMethod === "WISE" || paymentMethod === "REVOLUT" || paymentMethod === "CRYPTO";

  if (!isCreditCardLink && !isTransfer) return null;

  const minPct = config?.minimumDepositPercentage ?? 50;
  const depositAmount = Math.round(((totalAmount * minPct) / 100) * 100) / 100;
  const remainingBalance = Math.max(0, Math.round((totalAmount - depositAmount) * 100) / 100);

  return (
    <div className="mt-6 space-y-5 text-left">
      {/* Summary Header */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0">
          <div className="text-[#717171]">Order Number</div>
          <div className="font-bold text-[#18282A] break-all">{bookingReference}</div>
        </div>
        {bookingDate && (
          <div className="min-w-0">
            <div className="text-[#717171]">Booking Date</div>
            <div className="font-semibold text-[#18282A]">{bookingDate}</div>
          </div>
        )}
        <div className="min-w-0">
          <div className="text-[#717171]">Total Amount</div>
          <div className="font-bold text-[#176779]">
            {currency} {totalAmount.toLocaleString()}
          </div>
        </div>
        <div className="min-w-0">
          <div className="text-[#717171]">Payment Method</div>
          <div className="font-semibold text-[#18282A]">
            {isCreditCardLink
              ? "Pay Deposit By Secure Credit Card Link"
              : "Wise Revolut or Crypto transfer"}
          </div>
        </div>
      </div>

      {/* Variant A: Pay Deposit By Secure Credit Card Link */}
      {isCreditCardLink && (
        <div className="rounded-xl border border-[#D5E6EA] bg-[#F2F9FA] p-4 space-y-2.5 text-xs text-[#18282A]">
          <h2 className="text-sm font-bold text-[#18282A]">
            Deposit Payment Instructions
          </h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              Total Booking Amount: <strong>{currency} {totalAmount.toLocaleString()}</strong>
            </div>
            <div>
              Required Deposit ({minPct}%):{" "}
              <strong>{currency} {depositAmount.toLocaleString()}</strong>
            </div>
            <div>
              Remaining Balance: <strong>{currency} {remainingBalance.toLocaleString()}</strong>
            </div>
          </div>
          {paymentLinkUrl ? (
            <div>
              Secure Payment Link:{" "}
              <a
                href={paymentLinkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#176779] underline break-all"
              >
                {paymentLinkUrl}
              </a>
            </div>
          ) : (
            <p className="text-[#484848]">
              {config?.creditCardLinkMode === "MANUAL"
                ? "Our team will send your secure credit card payment link to your booking email."
                : "Your secure payment link will be delivered to your booking email."}
            </p>
          )}
          {config?.creditCardLink?.instructions && (
            <p className="whitespace-pre-line text-[#484848]">
              {config.creditCardLink.instructions}
            </p>
          )}
        </div>
      )}

      {/* Variant B: Wise Revolut or Crypto Transfer */}
      {isTransfer && (
        <div className="rounded-xl border border-[#D5E6EA] bg-[#F2F9FA] p-4 space-y-3 text-xs text-[#18282A]">
          <h2 className="text-sm font-bold text-[#18282A]">
            Wise, Revolut &amp; Crypto Payment Instructions
          </h2>
          <p className="text-[#484848]">
            Use the configured payment links or transfer details below to complete your payment.
            Your booking will be confirmed after our team verifies the payment.
          </p>

          {(() => {
            const revolutUrl = config?.revolut?.paymentLinkUrl?.trim() || REVOLUT_PAYMENT_URL;
            const wiseUrl = config?.wise?.paymentLinkUrl?.trim() || WISE_PAYMENT_URL;
            return (
              <>
                <div className="rounded-lg border border-[#E5EAED] bg-white p-3 space-y-1.5">
                  <div className="font-bold text-[#18282A]">Revolut Payment Details</div>
                  <div>
                    Payment Link:{" "}
                    <a
                      href={revolutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#176779] underline break-all"
                    >
                      {revolutUrl}
                    </a>
                  </div>
                  <div>
                    <a
                      href={revolutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-lg bg-[#176779] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#135664]"
                    >
                      Pay with Revolut
                    </a>
                  </div>
                  {config?.revolut?.accountHolderName && (
                    <div>Account Holder: {config.revolut.accountHolderName}</div>
                  )}
                  {config?.revolut?.supportedCurrency && (
                    <div>Currency: {config.revolut.supportedCurrency}</div>
                  )}
                  {config?.revolut?.accountDetails && (
                    <pre className="whitespace-pre-wrap text-[11px]">
                      {config.revolut.accountDetails}
                    </pre>
                  )}
                  {config?.revolut?.instructions && (
                    <p className="whitespace-pre-line text-[#484848]">
                      {config.revolut.instructions}
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-[#E5EAED] bg-white p-3 space-y-1.5">
                  <div className="font-bold text-[#18282A]">Wise Payment Details</div>
                  <div>
                    Payment Link:{" "}
                    <a
                      href={wiseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#176779] underline break-all"
                    >
                      {wiseUrl}
                    </a>
                  </div>
                  <div>
                    <a
                      href={wiseUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center rounded-lg bg-[#176779] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#135664]"
                    >
                      Pay with Wise
                    </a>
                  </div>
                  {config?.wise?.accountHolderName && (
                    <div>Account Holder: {config.wise.accountHolderName}</div>
                  )}
                  {config?.wise?.supportedCurrency && (
                    <div>Currency: {config.wise.supportedCurrency}</div>
                  )}
                  {config?.wise?.accountDetails && (
                    <pre className="whitespace-pre-wrap text-[11px]">{config.wise.accountDetails}</pre>
                  )}
                  {config?.wise?.instructions && (
                    <p className="whitespace-pre-line text-[#484848]">{config.wise.instructions}</p>
                  )}
                </div>
              </>
            );
          })()}

          {(config?.crypto?.exchangeInstructions ||
            config?.crypto?.instructions ||
            (config?.crypto?.assets || []).some((a) => a.enabled)) && (
            <div className="rounded-lg border border-[#E5EAED] bg-white p-3 space-y-1.5">
              <div className="font-bold text-[#18282A]">Crypto Payment Details</div>
              {config?.crypto?.exchangeInstructions && (
                <p className="whitespace-pre-line text-[#484848]">
                  {config.crypto.exchangeInstructions}
                </p>
              )}
              {config?.crypto?.instructions && (
                <p className="whitespace-pre-line text-[#484848]">{config.crypto.instructions}</p>
              )}
              {(config?.crypto?.assets || [])
                .filter((a) => a.enabled)
                .map((asset, idx) => (
                  <div key={idx} className="border-t border-[#F0F0F0] pt-1.5 space-y-0.5">
                    <div className="font-semibold">
                      {asset.name ? `${asset.name} (${asset.symbol})` : asset.symbol} —{" "}
                      {asset.network}
                    </div>
                    <div className="font-mono text-[11px] break-all">{asset.walletAddress}</div>
                    {asset.conversionRule && (
                      <div className="text-[#484848]">Rate/Rule: {asset.conversionRule}</div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Order & Billing Details */}
      <div className="rounded-xl border border-[#E5EAED] bg-white p-4 space-y-2 text-xs">
        <h3 className="text-sm font-bold text-[#18282A]">Order Details</h3>
        {tourTitle && (
          <div className="flex justify-between">
            <span className="text-[#717171]">Tour</span>
            <span className="font-semibold text-[#18282A]">{tourTitle}</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-[#717171]">Total</span>
          <span className="font-bold text-[#18282A]">
            {currency} {totalAmount.toLocaleString()}
          </span>
        </div>
        {(customerName || customerEmail) && (
          <div className="border-t border-[#F0F0F0] pt-2">
            <div className="font-semibold text-[#18282A]">Billing Details</div>
            {customerName && <div className="text-[#484848]">{customerName}</div>}
            {customerEmail && <div className="text-[#484848]">{customerEmail}</div>}
          </div>
        )}
      </div>
    </div>
  );
}
