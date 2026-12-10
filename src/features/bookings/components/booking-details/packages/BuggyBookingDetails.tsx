"use client";

import * as React from "react";
import { formatReportMoney } from "@/features/admin/utils/format";
import { formatDurationFromMinutes } from "@/features/tours/utils/duration-converter";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { PackageBookingDetailsProps } from "../types";

interface BuggySnapshotData {
  packageId?: string;
  optionName?: string;
  buggyModel?: string;
  model?: string | null;
  durationLabel?: string;
  durationMinutes?: number;
  maxCapacityPerBuggy?: number;
  unitPrice?: number;
  buggyQuantity?: number;
  buggySubtotal?: number;
  riderQuantity?: number;
  riderPrice?: number;
  riderSubtotal?: number;
  adultPassengerQuantity?: number;
  adultPassengerPrice?: number;
  adultPassengerSubtotal?: number;
  childPassengerQuantity?: number;
  childPassengerPrice?: number;
  childPassengerSubtotal?: number;
  totalOccupants?: number;
  subtotal?: number;
}

export function BuggyBookingDetails({ booking }: PackageBookingDetailsProps) {
  const meta = (booking.metadata || {}) as Record<string, unknown>;
  const snap = meta.buggyPricingSnapshot as BuggySnapshotData | undefined;
  const transferSnap = extractBookingTransferSnapshot(meta);
  const lastTransferAmend = extractLastTransferAmendment(meta);
  const cur = booking.currency || "THB";

  const durationBadge =
    snap?.durationLabel ||
    (snap?.durationMinutes && snap.durationMinutes > 0
      ? formatDurationFromMinutes(snap.durationMinutes)
      : null);

  const optionLabel =
    snap?.optionName || snap?.buggyModel || booking.package?.name || "Buggy Option";
  const modelLabel = snap?.model && snap.model !== optionLabel ? snap.model : null;
  const buggyQty = snap?.buggyQuantity ?? booking.packageQuantity ?? 1;

  return (
    <div data-testid="buggy-booking-details" className="space-y-3">
      {(snap || booking.package?.name) && (
        <div className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFC] p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="font-bold text-[#18282A]">Buggy Booking Configuration</span>
              {modelLabel && (
                <span className="ml-2 text-[11px] text-[#74818A]">({modelLabel})</span>
              )}
            </div>
            {durationBadge && (
              <span className="rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]">
                {durationBadge}
              </span>
            )}
          </div>
          <div className="space-y-1 text-[#526069]">
            <div className="flex justify-between gap-2">
              <span>
                {optionLabel}
                {snap?.unitPrice != null && snap.unitPrice > 0
                  ? ` (${buggyQty} × ${formatReportMoney(snap.unitPrice, cur)})`
                  : ""}
              </span>
              <span className="font-semibold text-[#18282A] shrink-0">
                {snap?.buggySubtotal != null && snap.buggySubtotal > 0
                  ? formatReportMoney(snap.buggySubtotal, cur)
                  : `× ${buggyQty}`}
              </span>
            </div>
            {(snap?.riderQuantity ?? 0) > 0 && (
              <div className="flex justify-between gap-2">
                <span>
                  Riders ({snap!.riderQuantity}
                  {snap?.riderPrice != null && snap.riderPrice > 0
                    ? ` × ${formatReportMoney(snap.riderPrice, cur)}`
                    : ""}
                  )
                </span>
                <span className="font-semibold text-[#18282A] shrink-0">
                  {snap?.riderSubtotal != null
                    ? formatReportMoney(snap.riderSubtotal, cur)
                    : `${snap!.riderQuantity}`}
                </span>
              </div>
            )}
            {(snap?.adultPassengerQuantity ?? 0) > 0 && (
              <div className="flex justify-between gap-2">
                <span>
                  Adult Passengers ({snap!.adultPassengerQuantity}
                  {snap?.adultPassengerPrice != null && snap.adultPassengerPrice > 0
                    ? ` × ${formatReportMoney(snap.adultPassengerPrice, cur)}`
                    : ""}
                  )
                </span>
                <span className="font-semibold text-[#18282A] shrink-0">
                  {snap?.adultPassengerSubtotal != null
                    ? formatReportMoney(snap.adultPassengerSubtotal, cur)
                    : `${snap!.adultPassengerQuantity}`}
                </span>
              </div>
            )}
            {(snap?.childPassengerQuantity ?? 0) > 0 && (
              <div className="flex justify-between gap-2">
                <span>
                  Child Passengers ({snap!.childPassengerQuantity}
                  {snap?.childPassengerPrice != null && snap.childPassengerPrice > 0
                    ? ` × ${formatReportMoney(snap.childPassengerPrice, cur)}`
                    : ""}
                  )
                </span>
                <span className="font-semibold text-[#18282A] shrink-0">
                  {snap?.childPassengerSubtotal != null
                    ? formatReportMoney(snap.childPassengerSubtotal, cur)
                    : `${snap!.childPassengerQuantity}`}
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
