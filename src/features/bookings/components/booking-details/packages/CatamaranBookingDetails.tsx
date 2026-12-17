"use client";

import * as React from "react";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { BookingDetailsRecord } from "../types";
import {
  CatamaranSnapshotSummary,
  type CatamaranSnapshotData,
} from "../CatamaranSnapshotSummary";

export function CatamaranBookingDetails({ booking }: { booking: BookingDetailsRecord }) {
  const meta = (booking.metadata || {}) as Record<string, unknown>;
  const snapshot = meta.catamaranPricingSnapshot as CatamaranSnapshotData | undefined;
  const transferSnap = extractBookingTransferSnapshot(booking.metadata);
  const lastTransferAmend = extractLastTransferAmendment(booking.metadata);

  return (
    <div data-testid="catamaran-booking-details" className="space-y-3">
      {snapshot ? (
        <CatamaranSnapshotSummary snapshot={snapshot} />
      ) : (
        <div className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5 text-xs text-cyan-900">
          Catamaran booking (no pricing snapshot recorded).
        </div>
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
