"use client";

import * as React from "react";
import { formatReportMoney } from "@/features/admin/utils/format";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { PackageBookingDetailsProps } from "../types";

interface BuggySnapshotData {
  buggyModel?: string;
  durationLabel?: string;
  buggyQuantity?: number;
  riderQuantity?: number;
  adultPassengerQuantity?: number;
  childPassengerQuantity?: number;
  subtotal?: number;
}

export function BuggyBookingDetails({ booking }: PackageBookingDetailsProps) {
  const meta = (booking.metadata || {}) as Record<string, unknown>;
  const snap = meta.buggyPricingSnapshot as BuggySnapshotData | undefined;
  const transferSnap = extractBookingTransferSnapshot(meta);
  const lastTransferAmend = extractLastTransferAmendment(meta);
  const cur = booking.currency || "THB";

  return (
    <div data-testid="buggy-booking-details" className="space-y-3">
      {(snap || booking.package?.name) && (
        <div className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFC] p-3.5 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#18282A]">Buggy Booking Configuration</span>
            {snap?.durationLabel && (
              <span className="rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]">
                {snap.durationLabel}
              </span>
            )}
          </div>
          <div className="space-y-1 text-[#526069]">
            <div className="flex justify-between">
              <span>{snap?.buggyModel || booking.package?.name || "Buggy Option"}</span>
              <span className="font-semibold text-[#18282A]">
                × {snap?.buggyQuantity ?? booking.packageQuantity ?? 1}
              </span>
            </div>
            {(snap?.riderQuantity != null || snap?.adultPassengerQuantity != null) && (
              <div className="flex justify-between">
                <span>Drivers / Passengers</span>
                <span className="font-semibold text-[#18282A]">
                  {snap?.riderQuantity ?? 0} Drivers · {(snap?.adultPassengerQuantity ?? 0) + (snap?.childPassengerQuantity ?? 0)} Passengers
                </span>
              </div>
            )}
            {snap?.subtotal != null && (
              <div className="flex justify-between border-t border-[#E5EAED] pt-1.5">
                <span>Buggy Subtotal</span>
                <span className="font-bold text-[#176779]">
                  {formatReportMoney(snap.subtotal, cur)}
                </span>
              </div>
            )}
          </div>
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
