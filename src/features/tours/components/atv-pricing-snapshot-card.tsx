"use client";

import React from "react";

export interface AtvPricingSnapshotData {
  currency?: string;
  atvQuantity?: number;
  atvCharterPrice?: number;
  adultQuantity?: number;
  adultPrice?: number;
  childQuantity?: number;
  childPrice?: number;
  riderQuantity?: number;
  riderUnitPrice?: number;
  riderSubtotal?: number;
  passengerQuantity?: number;
  passengerUnitPrice?: number;
  passengerSubtotal?: number;
  subtotal?: number;
  durationOptionId?: string;
  durationLabel?: string;
  routeDescription?: string;
  pickupArea?: string;
  pickupTime?: string;
}

export function AtvPricingSnapshotCard({
  snapshot,
  fallbackCurrency = "THB",
}: {
  snapshot?: AtvPricingSnapshotData | null;
  fallbackCurrency?: string;
}) {
  if (!snapshot) return null;

  const currency = snapshot.currency || fallbackCurrency;
  const isDurationBased = Boolean(snapshot.durationOptionId || snapshot.riderQuantity !== undefined);
  const riderQty = snapshot.riderQuantity ?? snapshot.atvQuantity;
  const riderPrice = snapshot.riderUnitPrice ?? snapshot.atvCharterPrice ?? 0;
  const passengerQty = snapshot.passengerQuantity ?? snapshot.adultQuantity ?? 0;
  const passengerPrice = snapshot.passengerUnitPrice ?? snapshot.adultPrice ?? 0;

  return (
    <div
      data-testid="atv-pricing-snapshot-card"
      className="rounded-xl border border-[#D5E6EA] bg-[#F2F9FA] p-4 space-y-2 text-xs text-[#18282A]"
    >
      <div className="font-bold text-[#18282A]">ATV Booking Summary (Historical Snapshot)</div>
      {snapshot.durationLabel && (
        <div>
          Duration: <strong>{snapshot.durationLabel}</strong>
        </div>
      )}
      {snapshot.routeDescription && (
        <div className="text-[#484848]">Route: {snapshot.routeDescription}</div>
      )}
      {(snapshot.pickupArea || snapshot.pickupTime) && (
        <div className="text-[#484848]" data-testid="atv-snapshot-pickup">
          Pickup:{" "}
          <strong>
            {[snapshot.pickupArea, snapshot.pickupTime].filter(Boolean).join(" · ")}
          </strong>
        </div>
      )}
      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 pt-1">
        {typeof riderQty === "number" && (
          <div>
            {isDurationBased ? "Riders" : "Drivers / ATV Units"}: <strong>{riderQty}</strong> × {currency}{" "}
            {Number(riderPrice).toLocaleString()}
          </div>
        )}
        {passengerQty > 0 && (
          <div>
            {isDurationBased ? "Passengers" : "Passengers (Adult)"}: <strong>{passengerQty}</strong> × {currency}{" "}
            {Number(passengerPrice).toLocaleString()}
          </div>
        )}
        {!isDurationBased && typeof snapshot.childQuantity === "number" && snapshot.childQuantity > 0 && (
          <div>
            Passengers (Child): <strong>{snapshot.childQuantity}</strong> × {currency}{" "}
            {Number(snapshot.childPrice ?? 0).toLocaleString()}
          </div>
        )}
      </div>
      {typeof snapshot.subtotal === "number" && (
        <div className="border-t border-[#D5E6EA] pt-1.5 font-bold text-[#176779]">
          ATV Subtotal: {currency} {snapshot.subtotal.toLocaleString()}
        </div>
      )}
    </div>
  );
}
