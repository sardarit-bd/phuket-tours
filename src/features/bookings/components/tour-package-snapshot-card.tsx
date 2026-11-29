"use client";

import * as React from "react";
import { Tag, MapPin, Clock, Car, Languages } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import type { TourPackagePricingSnapshot } from "@/features/tours/utils/tour-package-pricing";

interface TourPackageSnapshotCardProps {
  snapshot?: TourPackagePricingSnapshot | null;
  fallbackPackageName?: string | null;
}

function fmt(amount: number, currency: string): string {
  try {
    return formatPrice(amount, currency);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  }
}

export function TourPackageSnapshotCard({
  snapshot,
  fallbackPackageName,
}: TourPackageSnapshotCardProps) {
  if (!snapshot || typeof snapshot !== "object") {
    return null;
  }

  const currency = snapshot.currency || "THB";
  const packageName = snapshot.packageName || fallbackPackageName || "Tour Package";
  const finalTotal =
    typeof snapshot.finalTotal === "number" && Number.isFinite(snapshot.finalTotal)
      ? snapshot.finalTotal
      : snapshot.subtotal;

  return (
    <div
      data-testid="tour-package-snapshot-card"
      className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFB] p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[#E5EAED] pb-2">
        <div className="flex items-center gap-2">
          <Tag className="h-4 w-4 text-[#176779]" />
          <span className="text-xs font-bold uppercase tracking-wide text-[#176779]">
            Tour Package Pricing Snapshot
          </span>
        </div>
        <span className="text-xs font-semibold text-[#18282A] truncate">
          {packageName}
        </span>
      </div>

      <div className="space-y-1.5 text-xs">
        {/* Adult */}
        {snapshot.adultQuantity > 0 && (
          <div className="flex items-center justify-between text-[#516268]">
            <span>
              Adults: {snapshot.adultQuantity} × {fmt(snapshot.adultPrice, currency)}
              {snapshot.adultOriginalPrice && snapshot.adultOriginalPrice > snapshot.adultPrice ? (
                <span className="ml-1 text-[#8A9A9C] line-through">
                  {fmt(snapshot.adultOriginalPrice, currency)}
                </span>
              ) : null}
            </span>
            <span className="font-semibold text-[#18282A]">
              {fmt(snapshot.adultSubtotal, currency)}
            </span>
          </div>
        )}

        {/* Discount */}
        {typeof snapshot.discountAmount === "number" && snapshot.discountAmount > 0 && (
          <div className="flex items-center justify-between text-[#0E7A67]">
            <span>Adult Discount Applied</span>
            <span className="font-semibold">
              -{fmt(snapshot.discountAmount, currency)}
            </span>
          </div>
        )}

        {/* Child */}
        {snapshot.childQuantity > 0 && (
          <div className="flex items-center justify-between text-[#516268]">
            <span>
              Children{snapshot.childAgeRange ? ` (${snapshot.childAgeRange})` : ""}:{" "}
              {snapshot.childQuantity} × {fmt(snapshot.childPrice, currency)}
            </span>
            <span className="font-semibold text-[#18282A]">
              {fmt(snapshot.childSubtotal, currency)}
            </span>
          </div>
        )}

        {/* Infant */}
        {snapshot.infantQuantity > 0 && (
          <div className="flex items-center justify-between text-[#516268]">
            <span>
              Infants{snapshot.infantAgeRange ? ` (${snapshot.infantAgeRange})` : ""}:{" "}
              {snapshot.infantQuantity} ×{" "}
              {snapshot.infantPrice === 0 ? "Free" : fmt(snapshot.infantPrice, currency)}
            </span>
            <span
              className={
                snapshot.infantPrice === 0
                  ? "font-semibold text-[#0E7A67]"
                  : "font-semibold text-[#18282A]"
              }
            >
              {snapshot.infantPrice === 0 ? "Free" : fmt(snapshot.infantSubtotal, currency)}
            </span>
          </div>
        )}

        {/* Language Guide */}
        {snapshot.languageGuideSelected && snapshot.languageGuidePrice > 0 && (
          <div className="flex items-center justify-between text-[#516268]">
            <span className="inline-flex items-center gap-1">
              <Languages className="h-3.5 w-3.5 text-[#176779]" />
              Language Guide Add-on
            </span>
            <span className="font-semibold text-[#18282A]">
              +{fmt(snapshot.languageGuidePrice, currency)}
            </span>
          </div>
        )}

        {/* Pickup Location & Time */}
        {(snapshot.pickupLocation || snapshot.pickupTime) && (
          <div className="flex items-center justify-between text-[#516268] pt-1 border-t border-[#E5EAED]">
            <span className="inline-flex items-center gap-1 min-w-0 truncate">
              <MapPin className="h-3.5 w-3.5 text-[#176779] shrink-0" />
              <span className="truncate">{snapshot.pickupLocation || "Pickup"}</span>
            </span>
            {snapshot.pickupTime && (
              <span className="inline-flex items-center gap-1 font-medium text-[#176779] shrink-0 ml-2">
                <Clock className="h-3 w-3" />
                {snapshot.pickupTime}
              </span>
            )}
          </div>
        )}

        {/* Private Transfer */}
        {snapshot.isPrivateTransfer && (
          <div className="flex items-center justify-between text-[#516268]">
            <span className="inline-flex items-center gap-1">
              <Car className="h-3.5 w-3.5 text-[#176779]" />
              Private Transfer
              {snapshot.privateTransferVans && snapshot.privateTransferVans > 1
                ? ` (${snapshot.privateTransferVans} vans)`
                : ""}
            </span>
            <span className="font-semibold text-[#18282A]">
              {snapshot.privateTransferPrice && snapshot.privateTransferPrice > 0
                ? `+${fmt(snapshot.privateTransferPrice, currency)}`
                : "Selected"}
            </span>
          </div>
        )}

        {/* VAT */}
        {typeof snapshot.taxAmount === "number" && snapshot.taxAmount > 0 && (
          <div className="flex items-center justify-between text-[#516268]">
            <span>VAT{snapshot.taxRate ? ` (${snapshot.taxRate}%)` : ""}</span>
            <span className="font-semibold text-[#18282A]">
              +{fmt(snapshot.taxAmount, currency)}
            </span>
          </div>
        )}

        {/* Final Historical Total */}
        <div className="flex items-center justify-between border-t border-[#DCE5E7] pt-2 text-sm font-bold text-[#18282A]">
          <span>Historical Booking Total</span>
          <span className="text-[#176779]">{fmt(finalTotal, currency)}</span>
        </div>
      </div>
    </div>
  );
}
