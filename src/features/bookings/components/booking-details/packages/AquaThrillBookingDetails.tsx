"use client";

import * as React from "react";
import { formatReportMoney } from "@/features/admin/utils/format";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { PackageBookingDetailsProps } from "../types";

interface AquaThrillSnapshotData {
  boatModel?: string;
  boatSize?: string;
  durationLabel?: string;
  passengers?: number;
  maxPassengers?: number;
  sellingPrice?: number;
  discountAmount?: number;
  transferType?: string;
  transferRuleLabel?: string | null;
  pickupArea?: string | null;
  transferSurcharge?: number;
}

export function AquaThrillBookingDetails({ booking }: PackageBookingDetailsProps) {
  const meta = (booking.metadata || {}) as Record<string, unknown>;
  const snap = meta.aquaThrillSnapshot as AquaThrillSnapshotData | undefined;
  const transferSnap = extractBookingTransferSnapshot(meta);
  const lastTransferAmend = extractLastTransferAmendment(meta);
  const cur = booking.currency || "THB";

  return (
    <div data-testid="aquathrill-booking-details" className="space-y-3">
      {snap && (
        <div className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFC] p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#18282A]">AquaThrill Boat Configuration</span>
            {snap.durationLabel && (
              <span className="rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]">
                {snap.durationLabel}
              </span>
            )}
          </div>
          <div className="space-y-1 text-[#526069]">
            <div className="flex justify-between">
              <span>
                {snap.boatSize ? `${snap.boatSize} · ` : ""}
                {snap.boatModel || booking.service?.name || "AquaThrill Boat"}
              </span>
              {snap.sellingPrice != null && (
                <span className="font-semibold text-[#18282A]">
                  {formatReportMoney(snap.sellingPrice, cur)}
                </span>
              )}
            </div>
            {snap.passengers != null && (
              <div className="flex justify-between">
                <span>Passengers</span>
                <span className="font-semibold text-[#18282A]">
                  {snap.passengers}
                  {snap.maxPassengers ? ` / ${snap.maxPassengers} max` : ""}
                </span>
              </div>
            )}
            {snap.discountAmount != null && snap.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-semibold">-{formatReportMoney(snap.discountAmount, cur)}</span>
              </div>
            )}
            {!transferSnap && snap.transferType && (
              <div className="flex justify-between">
                <span>
                  Transfer:{" "}
                  {snap.transferType === "SELF_TRANSFER"
                    ? "Self-transfer to the pier"
                    : `${snap.pickupArea || "Hotel Transfer"}${snap.transferRuleLabel ? ` (${snap.transferRuleLabel})` : ""}`}
                </span>
                <span className="font-semibold text-[#18282A]">
                  {snap.transferSurcharge && snap.transferSurcharge > 0
                    ? formatReportMoney(snap.transferSurcharge, cur)
                    : "Included"}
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
