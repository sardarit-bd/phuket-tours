export type AccountingPreset = "today" | "7d" | "30d" | "month" | "quarter";

export interface AccountingQueryParams {
  preset?: AccountingPreset;
  from?: string;
  to?: string;
  currency?: string;
  operatorId?: string;
  page?: number;
  limit?: number;
}

export interface AccountingAppliedFilters {
  fromDate: string;
  toDate: string;
  timezone: string;
  currency: string | null;
  operatorId: string | null;
}

export interface CurrencyAccountingSummary {
  currency: string;
  bookingRevenue: number;
  costedBookingRevenue: number;
  eligibleCostedRefunds: number;
  customerCollections: number;
  customerRefunds: number;
  netCustomerCollections: number;
  customerOutstandingBalance: number;
  unpaidBookingsBalance: number;
  partiallyPaidBookingsBalance: number;
  operatorTotalCost: number;
  periodOperatorPayments: number;
  operatorPaidAmount: number;
  operatorOutstandingBalance: number;
  accrualGrossProfit: number | null;
  cashGrossProfit: number;
  eligibleBookingsCount: number;
  costedBookingsCount: number;
  uncostedBookingsCount: number;
  unassignedOperatorBookingsCount: number;
}

export interface AccountingSummaryResponse {
  filters: AccountingAppliedFilters;
  accountingBasis: {
    eligibleBookingStatuses: string[];
    bookingRevenueDateBasis: string;
    customerCollectionsDateBasis: string;
    customerRefundsDateBasis: string;
    operatorPaymentsDateBasis: string;
  };
  byCurrency: CurrencyAccountingSummary[];
}

export interface DailyAccountingRow {
  date: string;
  currency: string;
  openingCustomerReceivables: number;
  bookingRevenue: number;
  customerCollections: number;
  successfulRefunds: number;
  netCustomerCollections: number;
  closingCustomerReceivables: number;
  openingOperatorPayables: number;
  operatorCosts: number;
  operatorPayments: number;
  closingOperatorPayables: number;
  accrualGrossProfit: number | null;
  cashGrossProfit: number;
  uncostedBookingCount: number;
  unassignedOperatorBookingCount: number;
}

export interface DailyAccountingResponse {
  filters: AccountingAppliedFilters;
  rows: DailyAccountingRow[];
}

export interface OperatorPayableRow {
  operatorId: string | null;
  operatorName: string;
  currency: string;
  bookingsCount: number;
  costedBookingsCount: number;
  uncostedBookingsCount: number;
  totalOperatorCost: number;
  allocatedOperatorPaid: number;
  operatorPaidAmount: number;
  operatorOutstandingBalance: number;
}

export interface OperatorPayablesResponse {
  filters: AccountingAppliedFilters;
  items: OperatorPayableRow[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ReconciliationCurrencyRow {
  currency: string;
  bookingRevenue: number;
  customerCollections: number;
  customerRefunds: number;
  netCustomerCollections: number;
  customerOutstandingBalance: number;
  operatorTotalCost: number;
  periodOperatorPayments: number;
  operatorPaidAmount: number;
  operatorOutstandingBalance: number;
  netCashPosition: number;
  uncostedBookingsCount: number;
  unassignedOperatorBookingsCount: number;
}

export interface AccountingReconciliationResponse {
  filters: AccountingAppliedFilters;
  byCurrency: ReconciliationCurrencyRow[];
}

export interface OperatorPaymentAllocationRecord {
  id: string;
  bookingId: string;
  amount: string | number;
  createdAt: string;
  booking?: {
    id: string;
    bookingNumber?: string | null;
    status: string;
    currency: string;
    netPriceSnapshot: string | number | null;
    operatorPaymentStatus: "UNPAID" | "PARTIALLY_PAID" | "PAID";
    service?: { id: string; name: string };
  };
}

export interface OperatorPaymentRecord {
  id: string;
  operatorId: string;
  amount: string | number;
  currency: string;
  method: string;
  reference: string | null;
  paymentDate: string;
  status: "COMPLETED" | "VOIDED";
  notes: string | null;
  voidReason: string | null;
  voidedAt: string | null;
  createdAt: string;
  operator: { id: string; name: string; isActive: boolean };
  paidBy: { id: string; name: string; email: string };
  voidedBy: { id: string; name: string; email: string } | null;
  allocations: OperatorPaymentAllocationRecord[];
}

export interface ListOperatorPaymentsResponse {
  items: OperatorPaymentRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateOperatorPaymentPayload {
  operatorId: string;
  amount: number;
  currency?: string;
  method: string;
  reference?: string | null;
  paymentDate: string;
  notes?: string | null;
  allocations: { bookingId: string; amount: number }[];
}
