import * as React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AccountingSummarySection } from "./accounting-summary-section";
import { DailyAccountingTable } from "./daily-accounting-table";
import { AccountingDateFilters } from "./accounting-date-filters";

describe("AccountingSummarySection", () => {
  it("renders separate currency groups (THB and USD) and distinguishes Accrual vs Cash profit", () => {
    render(
      <AccountingSummarySection
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        byCurrency={[
          {
            currency: "THB",
            bookingRevenue: 10000,
            costedBookingRevenue: 8000,
            eligibleCostedRefunds: 1000,
            customerCollections: 7500,
            customerRefunds: 1500,
            netCustomerCollections: 6000,
            customerOutstandingBalance: 4000,
            unpaidBookingsBalance: 2500,
            partiallyPaidBookingsBalance: 1500,
            operatorTotalCost: 5000,
            periodOperatorPayments: 3000,
            operatorPaidAmount: 3000,
            operatorOutstandingBalance: 2000,
            accrualGrossProfit: 2000,
            cashGrossProfit: 3000,
            eligibleBookingsCount: 3,
            costedBookingsCount: 2,
            uncostedBookingsCount: 1,
            unassignedOperatorBookingsCount: 1,
          },
          {
            currency: "USD",
            bookingRevenue: 500,
            costedBookingRevenue: 0,
            eligibleCostedRefunds: 0,
            customerCollections: 500,
            customerRefunds: 0,
            netCustomerCollections: 500,
            customerOutstandingBalance: 0,
            unpaidBookingsBalance: 0,
            partiallyPaidBookingsBalance: 0,
            operatorTotalCost: 0,
            periodOperatorPayments: 0,
            operatorPaidAmount: 0,
            operatorOutstandingBalance: 0,
            accrualGrossProfit: null,
            cashGrossProfit: 500,
            eligibleBookingsCount: 1,
            costedBookingsCount: 0,
            uncostedBookingsCount: 1,
            unassignedOperatorBookingsCount: 0,
          },
        ]}
      />
    );

    expect(screen.getByTestId("summary-currency-THB")).toBeInTheDocument();
    expect(screen.getByTestId("summary-currency-USD")).toBeInTheDocument();
    expect(screen.getByText("THB 10,000.00")).toBeInTheDocument();
    expect(screen.getByText("THB 6,000.00")).toBeInTheDocument();
    expect(screen.getByText("Incomplete cost data")).toBeInTheDocument();
  });

  it("renders empty and error states cleanly", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <AccountingSummarySection byCurrency={[]} isLoading={false} isError={false} onRetry={onRetry} />
    );
    expect(screen.getByText(/No eligible financial activity/i)).toBeInTheDocument();

    rerender(
      <AccountingSummarySection byCurrency={[]} isLoading={false} isError={true} onRetry={onRetry} />
    );
    fireEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});

describe("DailyAccountingTable", () => {
  it("renders backend opening and closing customer/operator balances verbatim", () => {
    render(
      <DailyAccountingTable
        isLoading={false}
        isError={false}
        onRetry={vi.fn()}
        rows={[
          {
            date: "2026-12-25",
            currency: "THB",
            openingCustomerReceivables: 1000,
            bookingRevenue: 4500,
            customerCollections: 3000,
            successfulRefunds: 500,
            netCustomerCollections: 2500,
            closingCustomerReceivables: 2500,
            openingOperatorPayables: 500,
            operatorCosts: 2750,
            operatorPayments: 1000,
            closingOperatorPayables: 2250,
            accrualGrossProfit: 1250,
            cashGrossProfit: 1500,
            uncostedBookingCount: 0,
            unassignedOperatorBookingCount: 0,
          },
        ]}
      />
    );

    expect(screen.getByText("2026-12-25")).toBeInTheDocument();
    expect(screen.getByText("THB 4,500.00")).toBeInTheDocument();
    expect(screen.getByText("THB 2,250.00")).toBeInTheDocument();
    expect(screen.getByText("THB 1,250.00")).toBeInTheDocument();
  });
});

describe("AccountingDateFilters", () => {
  it("updates preset and validates inverted custom date ranges", () => {
    const onChange = vi.fn();
    render(<AccountingDateFilters filters={{ preset: "30d" }} onChange={onChange} />);

    fireEvent.click(screen.getByRole("button", { name: "This Quarter" }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ preset: "quarter", from: undefined, to: undefined })
    );

    fireEvent.change(screen.getByLabelText("From (Custom)"), { target: { value: "2026-12-25" } });
    fireEvent.change(screen.getByLabelText("To (Custom)"), { target: { value: "2026-12-01" } });
    fireEvent.click(screen.getByRole("button", { name: /apply range/i }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Start date cannot be after end date/i);
  });
});
