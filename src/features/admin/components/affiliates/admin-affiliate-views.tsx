"use client";

import * as React from "react";
import {
  useApproveAdminAffiliateMutation,
  useApproveAdminAffiliatePayoutMutation,
  useGetAdminAffiliateAuditEventsQuery,
  useGetAdminAffiliateBookingsQuery,
  useGetAdminAffiliateCommissionsQuery,
  useGetAdminAffiliateOverviewQuery,
  useGetAdminAffiliatePayoutsQuery,
  useGetAdminAffiliateSettingsQuery,
  useGetAdminAffiliatesQuery,
  useMarkAdminAffiliatePayoutPaidMutation,
  useReactivateAdminAffiliateMutation,
  useRejectAdminAffiliateMutation,
  useRejectAdminAffiliatePayoutMutation,
  useSetAdminAffiliateCommissionRateMutation,
  useSuspendAdminAffiliateMutation,
  useUpdateAdminAffiliateSettingsMutation,
} from "@/features/affiliate/api/affiliate-api";
import { Dialog } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

export function AdminAffiliateOverviewView() {
  const { data, isLoading, isError } = useGetAdminAffiliateOverviewQuery();
  const overview = data?.data;

  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Loading affiliate overview...</div>;
  if (isError || !overview) return <div className="p-6 text-sm text-red-600">Failed to load affiliate overview.</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Affiliate Overview</h1>
        <p className="text-sm text-muted-foreground">
          Global Rate: <strong>{Number(overview.settings.globalCommissionRate)}%</strong> ·
          Attribution Window: <strong>{overview.settings.attributionWindowDays} days</strong>
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Total Affiliates" value={String(overview.totalAffiliates)} />
        <MetricCard label="Pending Applications" value={String(overview.pendingApplications)} />
        <MetricCard label="Approved Affiliates" value={String(overview.approvedAffiliates)} />
        <MetricCard label="Total Clicks" value={overview.totalClicks.toLocaleString()} />
        <MetricCard label="Attributed Bookings" value={overview.totalAttributedBookings.toLocaleString()} />
        <MetricCard label="Net Commissions" value={`THB ${overview.totalNetCommissions.toFixed(2)}`} />
        <MetricCard
          label="Pending Payouts"
          value={`${overview.pendingPayoutsCount} (THB ${overview.pendingPayoutsAmount.toFixed(2)})`}
        />
        <MetricCard label="Total Paid Out" value={`THB ${overview.totalPaidOut.toFixed(2)}`} />
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}

export function AdminAffiliatesListView({ fixedStatus }: { fixedStatus?: "PENDING" }) {
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState(fixedStatus ?? "");
  const [rateOverrides, setRateOverrides] = React.useState<Record<string, string>>({});

  const { data, isLoading, isError } = useGetAdminAffiliatesQuery({
    status: (fixedStatus ?? statusFilter) || undefined,
    search: search || undefined,
  });

  const [approve] = useApproveAdminAffiliateMutation();
  const [reject] = useRejectAdminAffiliateMutation();
  const [suspend] = useSuspendAdminAffiliateMutation();
  const [reactivate] = useReactivateAdminAffiliateMutation();
  const [setCommissionRate] = useSetAdminAffiliateCommissionRateMutation();

  const items = data?.data?.items ?? [];

  const handleReject = async (id: string) => {
    const reason = window.prompt("Enter rejection reason (required):");
    if (!reason || reason.trim().length < 3) return;
    await reject({ id, reason: reason.trim() });
  };

  const handleSaveRate = async (id: string) => {
    const raw = rateOverrides[id];
    const value = raw === "" || raw === undefined ? null : Number(raw);
    if (value !== null && (!Number.isFinite(value) || value < 0 || value > 100)) return;
    await setCommissionRate({ id, commissionRateOverride: value });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">
          {fixedStatus === "PENDING" ? "Affiliate Applications" : "All Affiliates"}
        </h1>
        <div className="flex items-center gap-2">
          <Input
            placeholder="Search name, email, or code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-64"
          />
          {!fixedStatus && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border bg-background px-3 text-sm"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="SUSPENDED">Suspended</option>
            </select>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="pt-6">
          {isLoading && <p className="text-sm text-muted-foreground">Loading affiliates...</p>}
          {isError && <p className="text-sm text-red-600">Failed to load affiliates.</p>}
          {!isLoading && !isError && items.length === 0 && (
            <p className="text-sm text-muted-foreground">No affiliates found.</p>
          )}
          {items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4">Affiliate</th>
                    <th className="py-2 pr-4">Code</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Clicks / Bookings</th>
                    <th className="py-2 pr-4">Rate Override (%)</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((aff) => (
                    <tr key={aff.id} className="border-b last:border-0">
                      <td className="py-2 pr-4">
                        <div className="font-medium">{aff.user.name}</div>
                        <div className="text-xs text-muted-foreground">{aff.user.email}</div>
                      </td>
                      <td className="py-2 pr-4 font-mono text-xs">{aff.code}</td>
                      <td className="py-2 pr-4">
                        <Badge variant={aff.status === "REJECTED" || aff.status === "SUSPENDED" ? "outline" : "secondary"}>
                          {aff.status}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4 text-xs">
                        {aff._count.clicks} clicks · {aff._count.attributions} bookings
                      </td>
                      <td className="py-2 pr-4">
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            step="0.1"
                            min={0}
                            max={100}
                            className="h-8 w-20 text-xs"
                            placeholder="Global"
                            value={
                              rateOverrides[aff.id] ??
                              (aff.commissionRateOverride !== null ? String(aff.commissionRateOverride) : "")
                            }
                            onChange={(e) =>
                              setRateOverrides((prev) => ({ ...prev, [aff.id]: e.target.value }))
                            }
                          />
                          <Button size="sm" variant="outline" onClick={() => handleSaveRate(aff.id)}>
                            Save
                          </Button>
                        </div>
                      </td>
                      <td className="py-2">
                        <div className="flex flex-wrap gap-1">
                          {aff.status === "PENDING" && (
                            <>
                              <Button size="sm" onClick={() => approve(aff.id)}>
                                Approve
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => handleReject(aff.id)}>
                                Reject
                              </Button>
                            </>
                          )}
                          {aff.status === "APPROVED" && (
                            <Button size="sm" variant="outline" onClick={() => suspend({ id: aff.id })}>
                              Suspend
                            </Button>
                          )}
                          {aff.status === "SUSPENDED" && (
                            <Button size="sm" onClick={() => reactivate(aff.id)}>
                              Reactivate
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminAffiliateSettingsView() {
  const { data, isLoading } = useGetAdminAffiliateSettingsQuery();
  const [updateSettings, { isLoading: isSaving }] = useUpdateAdminAffiliateSettingsMutation();
  const settings = data?.data;

  const [globalRate, setGlobalRate] = React.useState("10");
  const [windowDays, setWindowDays] = React.useState("30");
  const [minPayout, setMinPayout] = React.useState("50");
  const [policy, setPolicy] = React.useState<"NET_AFTER_DISCOUNTS" | "GROSS">("NET_AFTER_DISCOUNTS");
  const [isActive, setIsActive] = React.useState(true);
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    if (!settings) return;
    setGlobalRate(String(settings.globalCommissionRate));
    setWindowDays(String(settings.attributionWindowDays));
    setMinPayout(String(settings.minimumPayoutAmount));
    setPolicy(settings.eligibleAmountPolicy);
    setIsActive(settings.isProgramActive);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    await updateSettings({
      globalCommissionRate: Number(globalRate),
      attributionWindowDays: Number(windowDays),
      minimumPayoutAmount: Number(minPayout),
      eligibleAmountPolicy: policy,
      isProgramActive: isActive,
    });
    setSaved(true);
  };

  if (isLoading) return <div className="p-6 text-sm text-muted-foreground">Loading affiliate settings...</div>;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Affiliate Commission & Program Settings</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSave} className="space-y-4 max-w-lg">
          <div>
            <label className="text-sm font-medium">Global Commission Rate (%)</label>
            <Input type="number" step="0.1" min={0} max={100} value={globalRate} onChange={(e) => setGlobalRate(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">Attribution Window (Days)</label>
            <Input type="number" min={1} max={365} value={windowDays} onChange={(e) => setWindowDays(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">Minimum Payout Threshold (THB)</label>
            <Input type="number" step="0.01" min={0} value={minPayout} onChange={(e) => setMinPayout(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium">Eligible Commission Amount Policy</label>
            <select
              value={policy}
              onChange={(e) => setPolicy(e.target.value as "NET_AFTER_DISCOUNTS" | "GROSS")}
              className="mt-1 flex h-9 w-full rounded-md border bg-background px-3 text-sm"
            >
              <option value="NET_AFTER_DISCOUNTS">Net Paid Amount After Discounts (Recommended)</option>
              <option value="GROSS">Gross Base Price</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Affiliate Program Active
          </label>
          {saved && <p className="text-sm text-teal-700">Settings updated. Historical commission records remain unchanged.</p>}
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Saving..." : "Save Settings"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

export function AdminAffiliatePayoutsView() {
  const [statusFilter, setStatusFilter] = React.useState<string>("");
  const { data, isLoading, isError } = useGetAdminAffiliatePayoutsQuery({
    status: statusFilter || undefined,
  });
  const [approve, { isLoading: isApproving }] = useApproveAdminAffiliatePayoutMutation();
  const [reject, { isLoading: isRejecting }] = useRejectAdminAffiliatePayoutMutation();
  const [markPaid, { isLoading: isMarkingPaid }] = useMarkAdminAffiliatePayoutPaidMutation();

  const items = data?.data?.items ?? [];

  // Dialog states
  const [approvingPayout, setApprovingPayout] = React.useState<any | null>(null);
  const [rejectingPayout, setRejectingPayout] = React.useState<any | null>(null);
  const [rejectionReason, setRejectionReason] = React.useState("");
  const [payingPayout, setPayingPayout] = React.useState<any | null>(null);
  const [transactionRef, setTransactionRef] = React.useState("");
  const [paidAtDate, setPaidAtDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [actionError, setActionError] = React.useState<string | null>(null);

  const handleApproveConfirm = async () => {
    if (!approvingPayout) return;
    setActionError(null);
    try {
      await approve(approvingPayout.id).unwrap();
      setApprovingPayout(null);
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message || "Failed to approve payout";
      setActionError(msg);
    }
  };

  const handleRejectConfirm = async () => {
    if (!rejectingPayout) return;
    setActionError(null);
    if (!rejectionReason.trim() || rejectionReason.trim().length < 3) {
      setActionError("Please provide a valid rejection reason (at least 3 characters).");
      return;
    }
    try {
      await reject({ id: rejectingPayout.id, reason: rejectionReason.trim() }).unwrap();
      setRejectingPayout(null);
      setRejectionReason("");
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message || "Failed to reject payout";
      setActionError(msg);
    }
  };

  const handleMarkPaidConfirm = async () => {
    if (!payingPayout) return;
    setActionError(null);
    if (!transactionRef.trim() || transactionRef.trim().length < 2) {
      setActionError("Transaction / Payment Reference ID is mandatory.");
      return;
    }
    try {
      await markPaid({
        id: payingPayout.id,
        payoutMethod: "Bank Transfer",
        transactionReference: transactionRef.trim(),
        paidAt: paidAtDate ? new Date(paidAtDate).toISOString() : new Date().toISOString(),
      }).unwrap();
      setPayingPayout(null);
      setTransactionRef("");
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message || "Failed to mark payout as paid";
      setActionError(msg);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle>Affiliate Payout Requests</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              Manual bank transfer workflow: review request bank details, approve, transfer funds outside platform, and record transaction reference.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground font-medium">Filter Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-md border bg-background px-2.5 text-xs font-medium"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending Review</option>
              <option value="APPROVED">Approved (Awaiting Transfer)</option>
              <option value="PAID">Paid</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && <p className="text-sm text-muted-foreground">Loading payout requests...</p>}
          {isError && <p className="text-sm text-red-600">Failed to load payout requests.</p>}
          {!isLoading && !isError && items.length === 0 && (
            <p className="text-sm text-muted-foreground">No payout requests found.</p>
          )}
          {items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2.5 pr-4">Affiliate</th>
                    <th className="py-2.5 pr-4">Amount</th>
                    <th className="py-2.5 pr-4">Recipient Bank Details</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Payment Reference</th>
                    <th className="py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((p) => {
                    const snapBank = p.payoutDetailsSnapshot?.bankDetails;
                    return (
                      <tr key={p.id} className="border-b last:border-0 hover:bg-muted/20">
                        <td className="py-2.5 pr-4">
                          <div className="font-medium text-sm">{p.affiliate?.user.name}</div>
                          <div className="text-xs text-muted-foreground">{p.affiliate?.user.email}</div>
                          <div className="text-[11px] text-teal-800 font-mono mt-0.5">Code: {p.affiliate?.code}</div>
                        </td>
                        <td className="py-2.5 pr-4 font-semibold text-sm">
                          {p.currency} {Number(p.amount).toFixed(2)}
                        </td>
                        <td className="py-2.5 pr-4 text-xs">
                          {snapBank ? (
                            <div>
                              <div className="font-medium text-foreground">{snapBank.bankName}</div>
                              <div className="text-muted-foreground">Holder: {snapBank.accountHolderName}</div>
                              <div className="font-mono text-muted-foreground mt-0.5">
                                A/C: {snapBank.accountNumber}
                                {snapBank.branchName ? ` (${snapBank.branchName})` : ""}
                              </div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic">No structured bank snapshot</span>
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
                        <td className="py-2.5 pr-4 text-xs">
                          {p.transactionReference ? (
                            <div>
                              <div className="font-mono font-semibold text-teal-900">{p.transactionReference}</div>
                              {p.paidAt && (
                                <div className="text-[11px] text-muted-foreground">
                                  {new Date(p.paidAt).toLocaleDateString()}
                                </div>
                              )}
                            </div>
                          ) : p.rejectionReason ? (
                            <span className="text-red-600 font-medium text-[11px]">Reason: {p.rejectionReason}</span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="py-2.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {p.status === "PENDING" && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs border-teal-600 text-teal-800 hover:bg-teal-50"
                                  onClick={() => {
                                    setActionError(null);
                                    setApprovingPayout(p);
                                  }}
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="h-8 text-xs"
                                  onClick={() => {
                                    setActionError(null);
                                    setRejectionReason("");
                                    setRejectingPayout(p);
                                  }}
                                >
                                  Reject
                                </Button>
                              </>
                            )}

                            {p.status === "APPROVED" && (
                              <>
                                <Button
                                  size="sm"
                                  className="h-8 text-xs bg-[#176779] hover:bg-[#135564] text-white"
                                  onClick={() => {
                                    setActionError(null);
                                    setTransactionRef("");
                                    setPaidAtDate(new Date().toISOString().slice(0, 10));
                                    setPayingPayout(p);
                                  }}
                                >
                                  Mark as Paid
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  className="h-8 text-xs"
                                  onClick={() => {
                                    setActionError(null);
                                    setRejectionReason("");
                                    setRejectingPayout(p);
                                  }}
                                >
                                  Reject
                                </Button>
                              </>
                            )}
                          </div>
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

      {/* APPROVE DIALOG */}
      <Dialog
        isOpen={Boolean(approvingPayout)}
        onClose={() => setApprovingPayout(null)}
        title="Approve Payout Request"
        description="Verify affiliate bank account details before approving for manual transfer."
      >
        {approvingPayout && (
          <div className="space-y-4 pt-2">
            <div className="rounded-md border bg-muted/40 p-3 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Affiliate:</span>
                <span className="font-medium">{approvingPayout.affiliate?.user?.name} ({approvingPayout.affiliate?.code})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Payout Amount:</span>
                <span className="font-bold text-teal-800">{approvingPayout.currency} {Number(approvingPayout.amount).toFixed(2)}</span>
              </div>
              <div className="pt-2 border-t mt-2">
                <div className="text-xs font-semibold text-muted-foreground uppercase">Bank Account Details:</div>
                {approvingPayout.payoutDetailsSnapshot?.bankDetails ? (
                  <div className="mt-1 space-y-0.5 text-xs font-mono">
                    <div>Bank: <strong className="font-sans">{approvingPayout.payoutDetailsSnapshot.bankDetails.bankName}</strong></div>
                    <div>Account Holder: <strong className="font-sans">{approvingPayout.payoutDetailsSnapshot.bankDetails.accountHolderName}</strong></div>
                    <div>Account Number: <strong>{approvingPayout.payoutDetailsSnapshot.bankDetails.accountNumber}</strong></div>
                    {approvingPayout.payoutDetailsSnapshot.bankDetails.branchName && (
                      <div>Branch: {approvingPayout.payoutDetailsSnapshot.bankDetails.branchName}</div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-amber-700 mt-1">No structured bank snapshot attached.</div>
                )}
              </div>
            </div>

            {actionError && <p className="text-xs text-red-600 font-medium">{actionError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setApprovingPayout(null)} disabled={isApproving}>
                Cancel
              </Button>
              <Button
                onClick={handleApproveConfirm}
                disabled={isApproving}
                className="bg-[#176779] hover:bg-[#135564] text-white"
              >
                {isApproving ? "Approving..." : "Confirm Approval"}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* REJECT DIALOG */}
      <Dialog
        isOpen={Boolean(rejectingPayout)}
        onClose={() => setRejectingPayout(null)}
        title="Reject Payout Request"
        description="Rejecting this payout releases the reserved commission back to the affiliate's available balance."
      >
        {rejectingPayout && (
          <div className="space-y-4 pt-2">
            <div className="rounded-md border bg-muted/40 p-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Affiliate:</span>
                <span className="font-medium">{rejectingPayout.affiliate?.user?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Amount:</span>
                <span className="font-semibold">{rejectingPayout.currency} {Number(rejectingPayout.amount).toFixed(2)}</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">
                Rejection Reason (Mandatory — visible to affiliate) *
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Bank account details provided do not match affiliate legal name. Please update bank details and resubmit."
                className="mt-1 w-full rounded-md border bg-background p-2.5 text-sm min-h-[90px]"
                required
              />
            </div>

            {actionError && <p className="text-xs text-red-600 font-medium">{actionError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setRejectingPayout(null)} disabled={isRejecting}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleRejectConfirm}
                disabled={isRejecting || !rejectionReason.trim()}
              >
                {isRejecting ? "Rejecting..." : "Reject Payout"}
              </Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* MARK AS PAID DIALOG */}
      <Dialog
        isOpen={Boolean(payingPayout)}
        onClose={() => setPayingPayout(null)}
        title="Record Bank Transfer Payment"
        description="Confirm that the manual bank transfer has been executed and record the transaction reference."
      >
        {payingPayout && (
          <div className="space-y-4 pt-2">
            <div className="rounded-md border bg-teal-50/40 border-teal-200 p-3 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Affiliate:</span>
                <span className="font-medium">{payingPayout.affiliate?.user?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Transfer Amount:</span>
                <span className="font-bold text-teal-800 text-base">{payingPayout.currency} {Number(payingPayout.amount).toFixed(2)}</span>
              </div>
              <div className="pt-2 border-t border-teal-100 mt-2">
                <div className="text-xs font-semibold uppercase text-teal-900">Transfer Destination Bank:</div>
                {payingPayout.payoutDetailsSnapshot?.bankDetails ? (
                  <div className="mt-1 space-y-0.5 text-xs font-mono">
                    <div>Bank: <strong className="font-sans">{payingPayout.payoutDetailsSnapshot.bankDetails.bankName}</strong></div>
                    <div>Account Holder: <strong className="font-sans">{payingPayout.payoutDetailsSnapshot.bankDetails.accountHolderName}</strong></div>
                    <div>Account Number: <strong className="text-teal-950 font-bold">{payingPayout.payoutDetailsSnapshot.bankDetails.accountNumber}</strong></div>
                    {payingPayout.payoutDetailsSnapshot.bankDetails.branchName && (
                      <div>Branch: {payingPayout.payoutDetailsSnapshot.bankDetails.branchName}</div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground mt-1">Method: {payingPayout.payoutMethod}</div>
                )}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">
                Bank Transfer Transaction / Reference Number *
              </label>
              <Input
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="e.g. KBANK-TXN-9847120938"
                className="mt-1 font-mono"
                required
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Enter the receipt, transaction ID or confirmation code from your online banking portal.
              </p>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">
                Payment Date *
              </label>
              <Input
                type="date"
                value={paidAtDate}
                onChange={(e) => setPaidAtDate(e.target.value)}
                className="mt-1"
                required
              />
            </div>

            {actionError && <p className="text-xs text-red-600 font-medium">{actionError}</p>}

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setPayingPayout(null)} disabled={isMarkingPaid}>
                Cancel
              </Button>
              <Button
                onClick={handleMarkPaidConfirm}
                disabled={isMarkingPaid || !transactionRef.trim()}
                className="bg-[#176779] hover:bg-[#135564] text-white"
              >
                {isMarkingPaid ? "Saving..." : "Confirm & Mark Paid"}
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

export function AdminAffiliateBookingsView() {
  const { data, isLoading, isError } = useGetAdminAffiliateBookingsQuery();
  const items = data?.data?.items ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Attributed Bookings</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Loading attributed bookings...</p>}
        {isError && <p className="text-sm text-red-600">Failed to load bookings.</p>}
        {!isLoading && !isError && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No attributed bookings yet.</p>
        )}
        {items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-4">Affiliate</th>
                  <th className="py-2 pr-4">Booking</th>
                  <th className="py-2 pr-4">Tour</th>
                  <th className="py-2 pr-4">Final Price</th>
                  <th className="py-2">Payment Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((b) => (
                  <tr key={b.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 font-mono text-xs">{b.referralCode}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{b.bookingId.slice(0, 8)}...</td>
                    <td className="py-2 pr-4">{b.booking?.service?.name || "Tour"}</td>
                    <td className="py-2 pr-4">
                      {b.booking?.currency} {Number(b.booking?.finalPrice ?? 0).toFixed(2)}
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

export function AdminAffiliateCommissionsView() {
  const { data, isLoading, isError } = useGetAdminAffiliateCommissionsQuery();
  const items = data?.data?.items ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Affiliate Commission Ledger</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Loading commission ledger...</p>}
        {isError && <p className="text-sm text-red-600">Failed to load commission ledger.</p>}
        {!isLoading && !isError && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No commission entries yet.</p>
        )}
        {items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Affiliate</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Eligible</th>
                  <th className="py-2 pr-4">Rate</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id} className="border-b last:border-0">
                    <td className="py-2 pr-4">{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{c.affiliate?.code}</td>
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

export function AdminAffiliateReportsView() {
  const { data, isLoading, isError } = useGetAdminAffiliateAuditEventsQuery();
  const items = data?.data?.items ?? [];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Affiliate Audit History & Reports</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading && <p className="text-sm text-muted-foreground">Loading audit history...</p>}
        {isError && <p className="text-sm text-red-600">Failed to load audit events.</p>}
        {!isLoading && !isError && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No audit events recorded yet.</p>
        )}
        {items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  <th className="py-2 pr-4">Timestamp</th>
                  <th className="py-2 pr-4">Entity</th>
                  <th className="py-2 pr-4">Action</th>
                  <th className="py-2 pr-4">Affiliate</th>
                  <th className="py-2">Actor</th>
                </tr>
              </thead>
              <tbody>
                {items.map((ev) => (
                  <tr key={ev.id} className="border-b last:border-0">
                    <td className="py-2 pr-4 text-xs">{new Date(ev.createdAt).toLocaleString()}</td>
                    <td className="py-2 pr-4 text-xs font-medium">{ev.entityType}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{ev.action}</td>
                    <td className="py-2 pr-4 font-mono text-xs">{ev.affiliate?.code || "—"}</td>
                    <td className="py-2 text-xs text-muted-foreground">{ev.actor?.name || ev.actorRole || "System"}</td>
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
