"use client";

import * as React from "react";
import {
  AtvPricingSnapshotCard,
  type AtvPricingSnapshotData,
} from "@/features/tours/components/atv-pricing-snapshot-card";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { PackageBookingDetailsProps } from "../types";

export function AtvBookingDetails({ booking }: PackageBookingDetailsProps) {
  const meta = (booking.metadata || {}) as Record<string, unknown>;
  const atvSnap = meta.atvPricingSnapshot as AtvPricingSnapshotData | undefined;
  const transferSnap = extractBookingTransferSnapshot(meta);
  const lastTransferAmend = extractLastTransferAmendment(meta);

  return (
    <div data-testid="atv-booking-details" className="space-y-3">
      {atvSnap && (
        <AtvPricingSnapshotCard
          snapshot={atvSnap}
          fallbackCurrency={booking.currency || "THB"}
        />
      )}
      {transferSnap && (
        <TransferSnapshotCard
          snapshot={transferSnap}
          lastAmendment={lastTransferAmend}
          compact
        />
      )}
    </div>
  );
}
