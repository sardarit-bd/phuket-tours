import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import * as React from "react";
import { AdminAffiliatePayoutsView } from "./admin-affiliate-views";
import * as affiliateApiHooks from "@/features/affiliate/api/affiliate-api";

vi.mock("@/features/affiliate/api/affiliate-api", () => ({
  useGetAdminAffiliateOverviewQuery: vi.fn(),
  useGetAdminAffiliatesQuery: vi.fn(),
  useApproveAdminAffiliateMutation: vi.fn(() => [vi.fn()]),
  useRejectAdminAffiliateMutation: vi.fn(() => [vi.fn()]),
  useSuspendAdminAffiliateMutation: vi.fn(() => [vi.fn()]),
  useReactivateAdminAffiliateMutation: vi.fn(() => [vi.fn()]),
  useSetAdminAffiliateCommissionRateMutation: vi.fn(() => [vi.fn()]),
  useGetAdminAffiliateSettingsQuery: vi.fn(),
  useUpdateAdminAffiliateSettingsMutation: vi.fn(() => [vi.fn()]),
  useGetAdminAffiliatePayoutsQuery: vi.fn(),
  useApproveAdminAffiliatePayoutMutation: vi.fn(),
  useRejectAdminAffiliatePayoutMutation: vi.fn(),
  useMarkAdminAffiliatePayoutPaidMutation: vi.fn(),
  useGetAdminAffiliateBookingsQuery: vi.fn(),
  useGetAdminAffiliateCommissionsQuery: vi.fn(),
  useGetAdminAffiliateAuditEventsQuery: vi.fn(),
}));

describe("AdminAffiliatePayoutsView Manual Payout Modal Flow", () => {
  it("renders pending and approved payouts with recipient bank details snapshot", () => {
    vi.mocked(affiliateApiHooks.useGetAdminAffiliatePayoutsQuery).mockReturnValue({
      data: {
        data: {
          items: [
            {
              id: "payout-1",
              amount: 1200,
              currency: "THB",
              status: "PENDING",
              payoutMethod: "Bank Transfer",
              payoutDetailsSnapshot: {
                bankDetails: {
                  bankName: "Kasikornbank",
                  accountHolderName: "John Doe",
                  accountNumber: "1234567890",
                  branchName: "Phuket Town",
                },
              },
              affiliate: {
                code: "AFF-JOHN",
                user: { name: "John Doe", email: "john@example.com" },
              },
            },
            {
              id: "payout-2",
              amount: 2500,
              currency: "THB",
              status: "APPROVED",
              payoutMethod: "Bank Transfer",
              payoutDetailsSnapshot: {
                bankDetails: {
                  bankName: "Bangkok Bank",
                  accountHolderName: "Jane Smith",
                  accountNumber: "9876543210",
                },
              },
              affiliate: {
                code: "AFF-JANE",
                user: { name: "Jane Smith", email: "jane@example.com" },
              },
            },
          ],
        },
      },
      isLoading: false,
      isError: false,
    } as any);

    vi.mocked(affiliateApiHooks.useApproveAdminAffiliatePayoutMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false } as any,
    ]);
    vi.mocked(affiliateApiHooks.useRejectAdminAffiliatePayoutMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false } as any,
    ]);
    vi.mocked(affiliateApiHooks.useMarkAdminAffiliatePayoutPaidMutation).mockReturnValue([
      vi.fn().mockReturnValue({ unwrap: vi.fn().mockResolvedValue({}) }),
      { isLoading: false } as any,
    ]);

    render(<AdminAffiliatePayoutsView />);

    expect(screen.getByText("John Doe")).toBeInTheDocument();
    expect(screen.getByText("Kasikornbank")).toBeInTheDocument();
    expect(screen.getByText(/1234567890/)).toBeInTheDocument();

    expect(screen.getByText("Jane Smith")).toBeInTheDocument();
    expect(screen.getByText("Bangkok Bank")).toBeInTheDocument();
    expect(screen.getByText(/9876543210/)).toBeInTheDocument();

    // Verify Mark as Paid button opens modal with transaction reference input
    const markPaidBtn = screen.getByRole("button", { name: "Mark as Paid" });
    expect(markPaidBtn).toBeInTheDocument();
    fireEvent.click(markPaidBtn);

    expect(screen.getByText("Record Bank Transfer Payment")).toBeInTheDocument();
    expect(screen.getByText(/Confirm that the manual bank transfer has been executed/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/KBANK-TXN-/)).toBeInTheDocument();
  });
});
