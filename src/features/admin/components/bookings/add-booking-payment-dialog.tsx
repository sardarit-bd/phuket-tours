"use client";

import React, { useState } from "react";
import { PlusCircle, X } from "lucide-react";
import {
  useAddAdminBookingPaymentMutation,
  useAddStaffBookingPaymentMutation,
} from "../../api/admin-api";

interface AddBookingPaymentDialogProps {
  bookingId: string;
  currency?: string;
  outstandingBalance?: number;
  role?: "admin" | "staff";
  onSuccess?: () => void;
}

const PAYMENT_METHODS = [
  { value: "CASH", label: "Cash" },
  { value: "BANK_TRANSFER", label: "Bank Transfer" },
  { value: "CREDIT_CARD_LINK", label: "Credit Card Link" },
  { value: "WISE", label: "Wise" },
  { value: "REVOLUT", label: "Revolut" },
  { value: "CRYPTO", label: "Crypto" },
  { value: "PAYPAL", label: "PayPal" },
  { value: "STRIPE", label: "Stripe" },
  { value: "OMISE", label: "Omise" },
  { value: "OTHER", label: "Other" },
] as const;

export function AddBookingPaymentDialog({
  bookingId,
  currency = "THB",
  outstandingBalance = 0,
  role = "admin",
  onSuccess,
}: AddBookingPaymentDialogProps) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(
    outstandingBalance > 0 ? String(outstandingBalance) : ""
  );
  const [method, setMethod] = useState<string>("CASH");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");
  const [receiptUrl, setReceiptUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [addAdminPayment, { isLoading: isAdminSaving }] =
    useAddAdminBookingPaymentMutation();
  const [addStaffPayment, { isLoading: isStaffSaving }] =
    useAddStaffBookingPaymentMutation();
  const isSaving = isAdminSaving || isStaffSaving;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError("Please enter a valid payment amount greater than zero.");
      return;
    }

    try {
      const payload = {
        bookingId,
        body: {
          amount: numAmount,
          method,
          paymentDate,
          reference: reference.trim() || undefined,
          notes: notes.trim() || undefined,
          receiptUrl: receiptUrl.trim() || undefined,
          verified: true,
        },
      };
      if (role === "staff") {
        await addStaffPayment(payload).unwrap();
      } else {
        await addAdminPayment(payload).unwrap();
      }
      setOpen(false);
      setReference("");
      setNotes("");
      setReceiptUrl("");
      onSuccess?.();
    } catch (err: unknown) {
      const msg =
        (err as { data?: { message?: string } })?.data?.message ||
        "Failed to record payment.";
      setError(msg);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#007D8A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#006670]"
      >
        <PlusCircle className="h-3.5 w-3.5" />
        Add Payment
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-[12px] bg-white p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#EBEBEB] pb-3">
              <h3 className="text-sm font-bold text-[#222222]">
                Add Payment ({currency})
              </h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-[#717171] hover:text-[#222222]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#484848] mb-1">
                    Amount ({currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#484848] mb-1">
                    Payment Method
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                  >
                    {PAYMENT_METHODS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#484848] mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#484848] mb-1">
                    Transaction Reference / ID
                  </label>
                  <input
                    type="text"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    placeholder="Optional ref"
                    className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#484848] mb-1">
                  Receipt URL (optional)
                </label>
                <input
                  type="url"
                  value={receiptUrl}
                  onChange={(e) => setReceiptUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#484848] mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Installment or verification notes"
                  className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-[8px] border border-[#D5DDE2] px-3 py-1.5 text-xs font-semibold text-[#484848]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-[8px] bg-[#007D8A] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#006670] disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
