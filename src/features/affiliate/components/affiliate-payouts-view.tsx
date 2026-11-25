"use client";

import * as React from "react";
import Link from "next/link";
import {
  useGetMyAffiliateDashboardQuery,
  useGetMyAffiliatePayoutsQuery,
  useGetMyAffiliateProfileQuery,
  useRequestAffiliatePayoutMutation,
} from "../api/affiliate-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function AffiliatePayoutsView() {
  const { data: profileRes } = useGetMyAffiliateProfileQuery();
  const { data: dashRes } = useGetMyAffiliateDashboardQuery();
  const { data: payoutsRes, isLoading, isError } = useGetMyAffiliatePayoutsQuery();
  const [requestPayout, { isLoading: isSubmitting }] = useRequestAffiliatePayoutMutation();

  const [amount, setAmount] = React.useState("");
  const [message, setMessage] = React.useState<{ text: string; isError?: boolean } | null>(null);

  const availableBalance = payoutsRes?.data?.balances?.availableBalance ?? dashRes?.data?.availableBalance ?? 0;
  const minPayout = dashRes?.data?.minimumPayoutAmount ?? 50;
  const payouts = payoutsRes?.data?.items ?? [];

  const bankDetails = profileRes?.data?.payoutDetails?.bankDetails;
  const hasBankDetails = Boolean(
    bankDetails?.bankName && bankDetails?.accountHolderName && bankDetails?.accountNumber
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!hasBankDetails) {
      setMessage({
        text: "You must add and save your bank details before submitting a payout request.",
        isError: true,
      });
      return;
    }

    const parsed = Number(amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setMessage({ text: "Please enter a valid payout amount.", isError: true });
      return;
    }

    if (parsed < minPayout) {
      setMessage({
        text: `Amount must be at least the minimum payout threshold of THB ${minPayout.toFixed(2)}.`,
        isError: true,
      });
      return;
    }

    if (parsed > availableBalance) {
      setMessage({
        text: `Amount exceeds your available balance of THB ${availableBalance.toFixed(2)}.`,
        isError: true,
      });
      return;
    }

    try {
      await requestPayout({
        amount: parsed,
        payoutMethod: "Bank Transfer",
      }).unwrap();
      setAmount("");
      setMessage({
        text: "Payout request submitted successfully! Our team will review and process your manual bank transfer.",
      });
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message || "Failed to submit payout request.";
      setMessage({ text: msg, isError: true });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Affiliate Commission Payouts</h1>
        <p className="text-sm text-muted-foreground">
          Available Balance: <strong className="text-foreground">THB {availableBalance.toFixed(2)}</strong> ·
          Minimum Payout: <strong>THB {minPayout.toFixed(2)}</strong>
        </p>
      </div>

      {/* Bank Account Status Banner */}
      {!hasBankDetails || !bankDetails ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-sm">Bank Details Required</div>
            <div className="text-xs text-amber-800 mt-0.5">
              You need to configure your recipient bank account details before requesting a manual payout.
            </div>
          </div>
          <Button asChild size="sm" className="bg-[#176779] hover:bg-[#135564] text-white shrink-0">
            <Link href="/dashboard/affiliate/payment-details">Add Bank Details</Link>
          </Button>
        </div>
      ) : (
        <Card className="border-teal-100 bg-teal-50/30">
          <CardContent className="pt-4 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-teal-800">
                Registered Payout Bank Account
              </div>
              <div className="text-sm font-medium mt-1">
                {bankDetails.bankName} — {bankDetails.accountHolderName}
              </div>
              <div className="text-xs font-mono text-muted-foreground mt-0.5">
                Account: {bankDetails.accountNumberMasked || `•••• •••• •••• ${bankDetails.accountNumber.slice(-4)}`}
                {bankDetails.branchName ? ` · Branch: ${bankDetails.branchName}` : ""}
              </div>
            </div>
            <Button asChild variant="outline" size="sm" className="shrink-0 border-teal-300 text-teal-800">
              <Link href="/dashboard/affiliate/payment-details">Update Details</Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Request Manual Bank Transfer</CardTitle>
          <p className="text-xs text-muted-foreground">
            Once approved by Admin, your earnings will be manually transferred directly to your saved bank account.
          </p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-3 max-w-xl">
            <div className="w-56">
              <label className="text-xs font-medium text-muted-foreground">Payout Amount (THB) *</label>
              <Input
                type="number"
                step="0.01"
                min={minPayout}
                max={availableBalance}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={minPayout.toFixed(2)}
                disabled={!hasBankDetails || availableBalance < minPayout}
              />
            </div>
            <Button
              type="submit"
              disabled={isSubmitting || !hasBankDetails || availableBalance < minPayout}
              className="bg-[#176779] hover:bg-[#135564] text-white"
            >
              {isSubmitting ? "Submitting..." : "Submit Payout Request"}
            </Button>
          </form>

          {availableBalance < minPayout && hasBankDetails && (
            <p className="mt-2 text-xs text-muted-foreground">
              You need at least THB {minPayout.toFixed(2)} in available commission to request a payout.
            </p>
          )}

          {message && (
            <p
              className={`mt-3 text-sm font-medium ${
                message.isError ? "text-red-600" : "text-teal-700"
              }`}
            >
              {message.text}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Payout History & Status</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading && <p className="text-sm text-muted-foreground">Loading payouts...</p>}
          {isError && <p className="text-sm text-red-600">Failed to load payout history.</p>}
          {!isLoading && !isError && payouts.length === 0 && (
            <p className="text-sm text-muted-foreground">No payout requests submitted yet.</p>
          )}
          {payouts.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4">Requested Date</th>
                    <th className="py-2 pr-4">Amount</th>
                    <th className="py-2 pr-4">Method / Bank</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Payment Reference</th>
                    <th className="py-2">Paid Date / Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {payouts.map((p) => {
                    const snapBank = p.payoutDetailsSnapshot?.bankDetails;
                    return (
                      <tr key={p.id} className="border-b last:border-0">
                        <td className="py-2.5 pr-4 text-xs">
                          {new Date(p.requestedAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 pr-4 font-semibold">
                          {p.currency} {Number(p.amount).toFixed(2)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs">
                          <div>{p.payoutMethod || "Bank Transfer"}</div>
                          {snapBank && (
                            <div className="text-muted-foreground font-mono text-[11px]">
                              {snapBank.bankName} (
                              {snapBank.accountNumberMasked || `•••• ${snapBank.accountNumber.slice(-4)}`})
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge
                            variant={
                              p.status === "PAID"
                                ? "default"
                                : p.status === "APPROVED"
                                ? "secondary"
                                : p.status === "REJECTED"
                                ? "outline"
                                : "outline"
                            }
                            className={
                              p.status === "PAID"
                                ? "bg-teal-700 hover:bg-teal-800 text-white"
                                : p.status === "APPROVED"
                                ? "bg-blue-100 text-blue-800 border-blue-200"
                                : p.status === "REJECTED"
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }
                          >
                            {p.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-xs">
                          {p.transactionReference ? (
                            <span className="font-semibold text-teal-900">Ref: {p.transactionReference}</span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-2.5 text-xs text-muted-foreground">
                          {p.paidAt ? (
                            <span>Paid on {new Date(p.paidAt).toLocaleDateString()}</span>
                          ) : p.rejectionReason ? (
                            <span className="text-red-600 font-medium">Reason: {p.rejectionReason}</span>
                          ) : p.status === "APPROVED" ? (
                            <span className="text-blue-700 font-medium">Awaiting manual bank transfer</span>
                          ) : (
                            <span>Pending review</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
