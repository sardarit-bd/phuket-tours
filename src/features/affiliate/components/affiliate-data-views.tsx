"use client";

import * as React from "react";
import {
  useGetMyAffiliateBookingsQuery,
  useGetMyAffiliateClicksQuery,
  useGetMyAffiliateCommissionsQuery,
  useGetMyAffiliateProfileQuery,
  useUpdateMyAffiliateProfileMutation,
} from "../api/affiliate-api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function AffiliateClicksView() {
  const { data, isLoading, isError } = useGetMyAffiliateClicksQuery();
  const items = data?.data?.items ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Click Analytics</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Loading clicks...</p>}
        {isError && <p className="text-sm text-red-600">Failed to load click analytics.</p>}
        {!isLoading && !isError && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No referral clicks recorded yet.</p>
        )}
        {items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Landing URL</th>
                  <th className="py-2 pr-4">Referrer</th>
                  <th className="py-2">Attribution Expires</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-2 pr-4">{new Date(c.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{c.landingUrl}</td>
                    <td className="py-2 pr-4 text-xs text-muted-foreground">{c.referrer || "Direct"}</td>
                    <td className="py-2 text-xs">{new Date(c.expiresAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AffiliateBookingsView() {
  const { data, isLoading, isError } = useGetMyAffiliateBookingsQuery();
  const items = data?.data?.items ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Referred Bookings</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Loading referred bookings...</p>}
        {isError && <p className="text-sm text-red-600">Failed to load referred bookings.</p>}
        {!isLoading && !isError && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No referred bookings yet.</p>
        )}
        {items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-4">Booking ID</th>
                  <th className="py-2 pr-4">Tour</th>
                  <th className="py-2 pr-4">Final Price</th>
                  <th className="py-2 pr-4">Booking Status</th>
                  <th className="py-2">Payment Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs">{b.bookingId.slice(0, 8)}...</td>
                    <td className="py-2 pr-4">{b.booking?.service?.name || "Tour"}</td>
                    <td className="py-2 pr-4">
                      {b.booking?.currency} {Number(b.booking?.finalPrice ?? 0).toFixed(2)}
                    </td>
                    <td className="py-2 pr-4">
                      <Badge variant="secondary">{b.booking?.status}</Badge>
                    </td>
                    <td className="py-2">
                      <Badge variant="outline">{b.booking?.paymentStatus}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AffiliateCommissionsView() {
  const { data, isLoading, isError } = useGetMyAffiliateCommissionsQuery();
  const items = data?.data?.items ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Commission History</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Loading commissions...</p>}
        {isError && <p className="text-sm text-red-600">Failed to load commission history.</p>}
        {!isLoading && !isError && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No commissions recorded yet.</p>
        )}
        {items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Booking</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Eligible</th>
                  <th className="py-2 pr-4">Rate</th>
                  <th className="py-2 pr-4">Commission</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-2 pr-4">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{c.bookingId.slice(0, 8)}...</td>
                    <td className="py-2 pr-4">{c.entryType}</td>
                    <td className="py-2 pr-4">
                      {c.currency} {Number(c.eligibleAmount).toFixed(2)}
                    </td>
                    <td className="py-2 pr-4">{Number(c.commissionRate)}%</td>
                    <td className="py-2 pr-4 font-semibold">
                      {c.currency} {Number(c.amount).toFixed(2)}
                    </td>
                    <td className="py-2">
                      <Badge variant={c.status === "REVERSED" ? "outline" : "secondary"}>{c.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AffiliateProfileSettingsView({ mode = "profile" }: { mode?: "profile" | "payment" }) {
  const { data: profileRes, isLoading } = useGetMyAffiliateProfileQuery();
  const [updateProfile, { isLoading: isSaving }] = useUpdateMyAffiliateProfileMutation();
  const profile = profileRes?.data;

  const [websiteUrl, setWebsiteUrl] = React.useState("");
  const [promotionChannels, setPromotionChannels] = React.useState("");
  
  // Bank Details
  const [bankName, setBankName] = React.useState("");
  const [accountHolderName, setAccountHolderName] = React.useState("");
  const [accountNumber, setAccountNumber] = React.useState("");
  const [branchName, setBranchName] = React.useState("");
  const [swiftBic, setSwiftBic] = React.useState("");
  const [isEditingAccount, setIsEditingAccount] = React.useState(false);

  const [saved, setSaved] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!profile) return;
    setWebsiteUrl(profile.websiteUrl ?? "");
    setPromotionChannels(profile.promotionChannels ?? "");
    
    const existingBank = profile.payoutDetails?.bankDetails;
    if (existingBank) {
      setBankName(existingBank.bankName ?? "");
      setAccountHolderName(existingBank.accountHolderName ?? "");
      setAccountNumber(existingBank.accountNumber ?? "");
      setBranchName(existingBank.branchName ?? "");
      setSwiftBic(existingBank.swiftBic ?? "");
      setIsEditingAccount(false);
    } else {
      setIsEditingAccount(true);
    }
  }, [profile]);

  const existingBank = profile?.payoutDetails?.bankDetails;
  const hasExistingBank = Boolean(existingBank && existingBank.bankName && existingBank.accountNumber);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    setErrorMsg(null);

    if (mode === "payment" || bankName || accountHolderName || accountNumber) {
      if (!bankName.trim()) {
        setErrorMsg("Bank Name is required.");
        return;
      }
      if (!accountHolderName.trim()) {
        setErrorMsg("Account Holder Name is required.");
        return;
      }
      if (!accountNumber.trim() || accountNumber.trim().length < 5) {
        setErrorMsg("A valid Account Number (at least 5 characters) is required.");
        return;
      }
    }

    try {
      await updateProfile({
        websiteUrl,
        promotionChannels,
        payoutMethod: "Bank Transfer",
        bankDetails: {
          bankName: bankName.trim(),
          accountHolderName: accountHolderName.trim(),
          accountNumber: accountNumber.trim(),
          branchName: branchName.trim() || null,
          swiftBic: swiftBic.trim() || null,
        },
      }).unwrap();
      setSaved(true);
      setIsEditingAccount(false);
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message || "Failed to save settings.";
      setErrorMsg(msg);
    }
  };

  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Loading settings...</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{mode === "payment" ? "Bank Details & Payout Settings" : "Affiliate Profile & Settings"}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {mode === "payment"
            ? "Manage the bank account details used for all manual commission payout transfers."
            : "Update your public promotional channels and payout bank details."}
        </p>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4 max-w-lg">
          {mode === "profile" && (
            <>
              <div>
                <label className="text-sm font-medium">Website URL</label>
                <Input
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://yourwebsite.com"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Promotion Channels</label>
                <Input
                  value={promotionChannels}
                  onChange={(e) => setPromotionChannels(e.target.value)}
                  placeholder="Social media, blog, YouTube, travel agency..."
                />
              </div>
              <div className="pt-2 border-t font-semibold text-sm">Bank Account Details (For Payouts)</div>
            </>
          )}

          <div>
            <label className="text-sm font-medium">Bank Name *</label>
            <Input
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. Kasikornbank, Bangkok Bank, SCB"
              required
            />
          </div>

          <div>
            <label className="text-sm font-medium">Account Holder Name *</label>
            <Input
              value={accountHolderName}
              onChange={(e) => setAccountHolderName(e.target.value)}
              placeholder="e.g. Somchai Prasert"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">Account Number *</label>
              {hasExistingBank && !isEditingAccount && (
                <button
                  type="button"
                  onClick={() => setIsEditingAccount(true)}
                  className="text-xs text-[#176779] hover:underline"
                >
                  Edit Number
                </button>
              )}
            </div>
            {hasExistingBank && !isEditingAccount ? (
              <div className="flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2 text-sm font-mono">
                <span>{existingBank?.accountNumberMasked || `•••• •••• •••• ${accountNumber.slice(-4)}`}</span>
                <span className="text-xs text-muted-foreground">Saved</span>
              </div>
            ) : (
              <Input
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="e.g. 1234567890"
                required
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">Branch Name (Optional)</label>
              <Input
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="e.g. Patong Branch"
              />
            </div>
            <div>
              <label className="text-sm font-medium">SWIFT / BIC (Optional)</label>
              <Input
                value={swiftBic}
                onChange={(e) => setSwiftBic(e.target.value)}
                placeholder="e.g. KASITHBK"
              />
            </div>
          </div>

          {errorMsg && <p className="text-sm text-red-600 font-medium">{errorMsg}</p>}
          {saved && <p className="text-sm text-teal-700 font-medium">Bank details saved successfully.</p>}

          <Button type="submit" disabled={isSaving} className="bg-[#176779] hover:bg-[#135564] text-white">
            {isSaving ? "Saving..." : "Save Bank Details"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
