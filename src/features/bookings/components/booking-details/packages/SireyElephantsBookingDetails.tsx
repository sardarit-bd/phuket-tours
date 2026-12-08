"use client";

import * as React from "react";
import { formatReportMoney } from "@/features/admin/utils/format";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { PackageBookingDetailsProps } from "../types";

interface SireySnapshotData {
  programName?: string;
  adultQuantity?: number;
  childQuantity?: number;
  infantQuantity?: number;
  photographySelected?: boolean;
  photographyPrice?: number;
  subtotal?: number;
}

export function SireyElephantsBookingDetails({ booking }: PackageBookingDetailsProps) {
  const meta = (booking.metadata || {}) as Record<string, unknown>;
  const snap = meta.sireyElephantsSnapshot as SireySnapshotData | undefined;
  const transferSnap = extractBookingTransferSnapshot(meta);
  const lastTransferAmend = extractLastTransferAmendment(meta);
  const cur = booking.currency || "THB";

  return (
    <div data-testid="sirey-elephants-booking-details" className="space-y-3">
      {(snap || booking.package?.name) && (
        <div className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFC] p-3.5 text-xs space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#18282A]">Siray Elephant Experience</span>
            {snap?.photographySelected && (
              <span className="rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]">
                + Photography
              </span>
            )}
          </div>
          <div className="space-y-1 text-[#526069]">
            <div className="flex justify-between">
              <span>Program</span>
              <span className="font-semibold text-[#18282A]">
                {snap?.programName || booking.package?.name || booking.service?.name}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Participants</span>
              <span className="font-semibold text-[#18282A]">
                {snap?.adultQuantity ?? 1} Adult(s)
                {snap?.childQuantity ? ` · ${snap.childQuantity} Child(ren)` : ""}
                {snap?.infantQuantity ? ` · ${snap.infantQuantity} Infant(s)` : ""}
              </span>
            </div>
            {snap?.subtotal != null && (
              <div className="flex justify-between border-t border-[#E5EAED] pt-1.5">
                <span>Program Subtotal</span>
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
