"use client";

import * as React from "react";
import { formatReportMoney } from "@/features/admin/utils/format";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { PackageBookingDetailsProps } from "../types";

interface JetSkiPackageItem {
  packageId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  riders: number;
  maxWeightKg?: number;
  subtotal: number;
}

interface JetSkiInsuranceSnapshot {
  selected?: boolean;
  unitPrice?: number;
  maxCoverage?: number;
  pricingBasisUsed?: string;
  unitCount?: number;
  insuranceTotal?: number;
  currency?: string;
  overridePriceApplied?: boolean;
}

export function JetSkiBookingDetails({ booking }: PackageBookingDetailsProps) {
  const meta = (booking.metadata || {}) as Record<string, unknown>;
  const items = Array.isArray(meta.packageItems)
    ? (meta.packageItems as JetSkiPackageItem[])
    : [];
  const insuranceSnap = meta.jetskiInsuranceSnapshot as JetSkiInsuranceSnapshot | undefined;
  const transferSnap = extractBookingTransferSnapshot(meta);
  const lastTransferAmend = extractLastTransferAmendment(meta);
  const cur = booking.currency || "THB";
  const totalUnits = items.reduce((s, i) => s + Number(i.quantity || 0), 0);

  return (
    <div data-testid="jetski-booking-details" className="space-y-3">
      {items.length > 0 ? (
        <div className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFC] p-3.5 text-xs space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#18282A]">Jet Ski Models Selected</span>
            <span className="rounded-full bg-[#E8F6F8] px-2 py-0.5 text-[10px] font-semibold text-[#176779]">
              {totalUnits} {totalUnits === 1 ? "Unit" : "Units"}
            </span>
          </div>
          <div className="space-y-1.5">
            {items.map((item, idx) => (
              <div
                key={`${item.packageId}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-[#E5EAED] bg-white px-2.5 py-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-[#18282A] truncate">
                    {item.name} × {item.quantity}
                  </p>
                  <p className="text-[11px] text-[#74818A]">
                    {item.riders} {item.riders === 1 ? "Rider" : "Riders"}
                    {item.maxWeightKg ? ` · Max ${item.maxWeightKg} kg` : ""}
                  </p>
                </div>
                <span className="font-bold text-[#176779] shrink-0">
                  {formatReportMoney(item.subtotal, cur)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : booking.package?.name ? (
        <div className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFC] p-3.5 text-xs flex items-center justify-between">
          <div>
            <p className="font-bold text-[#18282A]">Jet Ski Model</p>
            <p className="text-[#526069] mt-0.5">
              {booking.package.name} × {booking.packageQuantity ?? 1}
            </p>
          </div>
          {booking.packagePriceSnapshot != null && (
            <span className="font-bold text-[#176779]">
              {formatReportMoney(Number(booking.packagePriceSnapshot), cur)}
            </span>
          )}
        </div>
      ) : null}

      {insuranceSnap && (
        <div
          data-testid="jetski-insurance-booking-details"
          className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFC] p-3.5 text-xs space-y-1.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-[#18282A]">Jet Ski Damage Insurance</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                insuranceSnap.selected
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-slate-100 text-slate-600"
              }`}
            >
              {insuranceSnap.selected ? "Included" : "Not Selected"}
            </span>
          </div>
          {insuranceSnap.selected && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#74818A]">
              <span>
                Coverage up to {formatReportMoney(Number(insuranceSnap.maxCoverage ?? 50000), cur)}
                {insuranceSnap.overridePriceApplied ? " · Admin/Staff price override" : ""}
              </span>
              <span className="font-bold text-[#176779]">
                {formatReportMoney(Number(insuranceSnap.insuranceTotal ?? 0), cur)}
              </span>
            </div>
          )}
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
