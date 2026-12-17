"use client";

import * as React from "react";
import { Anchor } from "lucide-react";

export interface CatamaranSnapshotData {
  packageType?: string;
  programName?: string;
  durationLabel?: string;
  destinationName?: string | null;
  departureSchedule?: string | null;
  seasonType?: string;
  seasonPeriodName?: string | null;
  priceBasisUsed?: string;
  appliedBasePrice?: number;
  includedGuests?: number;
  maxGuests?: number;
  totalGuests?: number;
  extraGuests?: number;
  additionalGuestUnitPrice?: number;
  additionalGuestTotal?: number;
  destinationSurcharge?: number;
  selectedFoodOptions?: Array<{ id: string; name: string; quantity: number; subtotal: number }>;
  foodTotal?: number;
  selectedOptionalServices?: Array<{ id: string; name: string; quantity: number; subtotal: number }>;
  optionalServicesTotal?: number;
  subtotal?: number;
  currency?: string;
}

export function CatamaranSnapshotSummary({
  snapshot,
}: {
  snapshot?: CatamaranSnapshotData | null;
}) {
  if (!snapshot) return null;
  const currency = snapshot.currency || "THB";
  const fmt = (n?: number) => `${currency} ${Number(n ?? 0).toLocaleString()}`;

  return (
    <div
      className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-4 space-y-3 text-sm"
      data-testid="catamaran-snapshot-summary"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-cyan-900">
          <Anchor className="h-4 w-4 text-cyan-700" />
          <span>Catamaran Charter Details</span>
        </div>
        {snapshot.seasonType && (
          <span className="rounded-full bg-cyan-100 px-2.5 py-0.5 text-xs font-medium text-cyan-800">
            {snapshot.seasonType === "PEAK" ? "Peak Season" : "Standard Season"}
          </span>
        )}
      </div>

      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-slate-500">Program &amp; Duration</dt>
          <dd className="font-medium text-slate-900">
            {snapshot.programName} ({snapshot.durationLabel})
          </dd>
        </div>
        {snapshot.destinationName && (
          <div>
            <dt className="text-slate-500">Destination</dt>
            <dd className="font-medium text-slate-900">{snapshot.destinationName}</dd>
          </div>
        )}
        {snapshot.departureSchedule && (
          <div>
            <dt className="text-slate-500">Departure Schedule</dt>
            <dd className="font-medium text-slate-900">{snapshot.departureSchedule}</dd>
          </div>
        )}
        <div>
          <dt className="text-slate-500">Guests</dt>
          <dd className="font-medium text-slate-900">
            {snapshot.totalGuests} total (up to {snapshot.includedGuests} included
            {snapshot.extraGuests ? `, +${snapshot.extraGuests} extra` : ""})
          </dd>
        </div>
      </dl>

      <div className="border-t border-cyan-200/70 pt-2 space-y-1 text-xs">
        <div className="flex justify-between">
          <span className="text-slate-600">Charter Base Price</span>
          <span className="font-medium">{fmt(snapshot.appliedBasePrice)}</span>
        </div>
        {Number(snapshot.additionalGuestTotal) > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-600">
              Additional Guests ({snapshot.extraGuests} × {fmt(snapshot.additionalGuestUnitPrice)})
            </span>
            <span className="font-medium">{fmt(snapshot.additionalGuestTotal)}</span>
          </div>
        )}
        {Number(snapshot.destinationSurcharge) > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-600">Destination Surcharge</span>
            <span className="font-medium">{fmt(snapshot.destinationSurcharge)}</span>
          </div>
        )}
        {snapshot.selectedFoodOptions && snapshot.selectedFoodOptions.length > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-600">
              Food Menu ({snapshot.selectedFoodOptions.map((f) => f.name).join(", ")})
            </span>
            <span className="font-medium">{fmt(snapshot.foodTotal)}</span>
          </div>
        )}
        {snapshot.selectedOptionalServices && snapshot.selectedOptionalServices.length > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-600">
              Onboard Services ({snapshot.selectedOptionalServices.map((s) => s.name).join(", ")})
            </span>
            <span className="font-medium">{fmt(snapshot.optionalServicesTotal)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-cyan-200/70 pt-1.5 font-semibold text-slate-900">
          <span>Catamaran Subtotal</span>
          <span>{fmt(snapshot.subtotal)}</span>
        </div>
      </div>
    </div>
  );
}
