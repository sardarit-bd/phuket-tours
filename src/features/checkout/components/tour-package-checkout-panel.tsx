"use client";

import * as React from "react";
import { Users, Languages, MapPin, Clock, Car, ShieldCheck, AlertCircle, Minus, Plus } from "lucide-react";
import { CustomSelect } from "@/components/ui/custom-select";
import { formatPrice } from "@/lib/utils";
import type {
  TourPackagePricingConfig,
  TourPackagePickupConfig,
} from "@/features/admin/types/product-builder";
import type { TourPackagePreviewResult } from "@/features/tours/utils/tour-package-pricing";

interface TourPackageCheckoutPanelProps {
  pricing: TourPackagePricingConfig;
  pickup: TourPackagePickupConfig | null;
  preview: TourPackagePreviewResult;
  adults: number;
  childrenCount: number;
  infants: number;
  onAdultsChange: (next: number) => void;
  onChildrenChange: (next: number) => void;
  onInfantsChange: (next: number) => void;
  includeLanguageGuide: boolean;
  onIncludeLanguageGuideChange: (next: boolean) => void;
  selectedPickupLocation: string;
  selectedPickupTime: string;
  onSelectPickup: (location: string, time: string) => void;
  isPrivateTransfer: boolean;
  onPrivateTransferChange: (next: boolean) => void;
  allowNoTransferNeeded?: boolean;
  noTransferNeeded?: boolean;
  onNoTransferNeededChange?: (next: boolean) => void;
}

function fmt(amount: number, currency: string): string {
  try {
    return formatPrice(amount, currency);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  }
}

export function TourPackageCheckoutPanel({
  pricing,
  pickup,
  preview,
  adults,
  childrenCount,
  infants,
  onAdultsChange,
  onChildrenChange,
  onInfantsChange,
  includeLanguageGuide,
  onIncludeLanguageGuideChange,
  selectedPickupLocation,
  selectedPickupTime,
  onSelectPickup,
  isPrivateTransfer,
  onPrivateTransferChange,
  allowNoTransferNeeded = false,
  noTransferNeeded = false,
  onNoTransferNeededChange,
}: TourPackageCheckoutPanelProps) {
  const currency = preview.currency;
  const maxGuests = preview.maxGuests;

  const canIncrement = (currentTotal: number) =>
    maxGuests === null ? currentTotal < 50 : currentTotal < maxGuests;

  return (
    <div
      data-testid="tour-package-checkout-panel"
      className="space-y-5 rounded-2xl border border-[#DCE5E7] bg-white p-5 sm:p-6 shadow-2xs"
    >
      {/* ── Passenger Selection ─────────────────────────────────────── */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4.5 w-4.5 text-[#176779]" />
            <h3 className="font-outfit text-base font-bold text-[#18282A]">
              Passengers
            </h3>
          </div>
          {(preview.minGuests || preview.maxGuests) && (
            <span className="text-xs text-[#74818A]">
              {preview.minGuests && preview.maxGuests
                ? `${preview.minGuests}–${preview.maxGuests} guests`
                : preview.minGuests
                  ? `Min ${preview.minGuests} guests`
                  : `Max ${preview.maxGuests} guests`}
            </span>
          )}
        </div>

        <div className="divide-y divide-[#EFF3F4] rounded-xl border border-[#E5EAED] px-4">
          {/* Adults */}
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-[#18282A]">Adults</p>
              <div className="flex items-baseline gap-1.5 text-xs">
                {preview.hasAdultDiscount ? (
                  <>
                    <span className="text-[#8A9A9C] line-through">
                      {fmt(preview.adultOriginalPrice, currency)}
                    </span>
                    <span className="font-semibold text-[#176779]">
                      {fmt(preview.adultUnitPrice, currency)} / adult
                    </span>
                  </>
                ) : (
                  <span className="text-[#74818A]">
                    {fmt(preview.adultUnitPrice, currency)} / adult
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Decrease adults"
                disabled={adults <= 1}
                onClick={() => onAdultsChange(Math.max(1, adults - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5E7] text-[#18282A] disabled:opacity-40 hover:bg-[#F4F8F9] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span data-testid="tp-adults-count" className="w-6 text-center text-sm font-bold text-[#18282A]">
                {adults}
              </span>
              <button
                type="button"
                aria-label="Increase adults"
                disabled={!canIncrement(preview.totalGuests)}
                onClick={() => onAdultsChange(adults + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5E7] text-[#18282A] disabled:opacity-40 hover:bg-[#F4F8F9] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Children */}
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-[#18282A]">
                Children
                {pricing.childAgeRange ? (
                  <span className="ml-1.5 text-xs font-normal text-[#74818A]">
                    (Ages {pricing.childAgeRange})
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-[#74818A]">
                {fmt(preview.childUnitPrice, currency)} / child
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Decrease children"
                disabled={childrenCount <= 0}
                onClick={() => onChildrenChange(Math.max(0, childrenCount - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5E7] text-[#18282A] disabled:opacity-40 hover:bg-[#F4F8F9] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span data-testid="tp-children-count" className="w-6 text-center text-sm font-bold text-[#18282A]">
                {childrenCount}
              </span>
              <button
                type="button"
                aria-label="Increase children"
                disabled={!canIncrement(preview.totalGuests)}
                onClick={() => onChildrenChange(childrenCount + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5E7] text-[#18282A] disabled:opacity-40 hover:bg-[#F4F8F9] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Infants */}
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-[#18282A]">
                Infants
                {pricing.infantAgeRange ? (
                  <span className="ml-1.5 text-xs font-normal text-[#74818A]">
                    (Ages {pricing.infantAgeRange})
                  </span>
                ) : null}
              </p>
              <p className="text-xs text-[#74818A]">
                {preview.freeInfant ? (
                  <span className="font-semibold text-[#0E7A67]">Free</span>
                ) : (
                  `${fmt(preview.infantUnitPrice, currency)} / infant`
                )}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Decrease infants"
                disabled={infants <= 0}
                onClick={() => onInfantsChange(Math.max(0, infants - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5E7] text-[#18282A] disabled:opacity-40 hover:bg-[#F4F8F9] cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span data-testid="tp-infants-count" className="w-6 text-center text-sm font-bold text-[#18282A]">
                {infants}
              </span>
              <button
                type="button"
                aria-label="Increase infants"
                disabled={!canIncrement(preview.totalGuests)}
                onClick={() => onInfantsChange(infants + 1)}
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5E7] text-[#18282A] disabled:opacity-40 hover:bg-[#F4F8F9] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {preview.guestLimitError && (
          <div
            data-testid="tp-guest-limit-error"
            className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{preview.guestLimitError}</span>
          </div>
        )}
      </div>

      {/* ── Optional Language Guide Add-on ──────────────────────────── */}
      {preview.languageGuideAvailable && (
        <div
          data-testid="tp-language-guide-section"
          className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3.5"
        >
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div className="flex items-center gap-2.5">
              <input
                type="checkbox"
                data-testid="tp-language-guide-checkbox"
                checked={includeLanguageGuide}
                onChange={(e) => onIncludeLanguageGuideChange(e.target.checked)}
                className="h-4 w-4 rounded border-[#CBD5E1] text-[#176779] focus:ring-[#176779]"
              />
              <div>
                <div className="flex items-center gap-1.5">
                  <Languages className="h-4 w-4 text-[#176779]" />
                  <span className="text-sm font-semibold text-[#18282A]">
                    Add Language Guide
                  </span>
                </div>
                <p className="text-xs text-[#74818A]">
                  Optional dedicated language guide add-on
                </p>
              </div>
            </div>
            <span className="text-sm font-bold text-[#176779] shrink-0">
              +{fmt(pricing.languageGuidePrice!, currency)}
            </span>
          </label>
        </div>
      )}

      {/* ── Pickup & Transfer Selection ─────────────────────────────── */}
      {(pickup || allowNoTransferNeeded) && (
        <div data-testid="tp-pickup-section" className="space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4.5 w-4.5 text-[#176779]" />
            <h3 className="font-outfit text-base font-bold text-[#18282A]">
              Pickup & Transfer
            </h3>
          </div>

          {/* Configured Pickup Locations & Free Transfer Piers (with No Transfer Required first when enabled) */}
          {(allowNoTransferNeeded || (pickup && (pickup.locations.length > 0 || pickup.freeTransferPiers.length > 0))) && (
            <div className="space-y-2">
              <label
                htmlFor="tp-pickup-select"
                className="block text-xs font-semibold text-[#516268]"
              >
                Hotel Pickup Area / Zone
              </label>
              <CustomSelect
                size="sm"
                searchable
                searchPlaceholder="Search pickup location..."
                value={noTransferNeeded ? "__NO_TRANSFER__" : selectedPickupLocation}
                onChange={(nextVal) => {
                  const val = String(nextVal);
                  if (val === "__NO_TRANSFER__") {
                    onNoTransferNeededChange?.(true);
                    onSelectPickup("", "");
                    onPrivateTransferChange(false);
                    return;
                  }
                  onNoTransferNeededChange?.(false);
                  const matched = pickup?.locations.find((l) => l.location === val);
                  onSelectPickup(val, matched?.pickupTime || "");
                }}
                options={[
                  ...(allowNoTransferNeeded
                    ? [{ value: "__NO_TRANSFER__", label: "No Transfer Required" }]
                    : [{ value: "", label: "Select pickup location..." }]),
                  ...(pickup?.locations ?? []).map((loc) => ({
                    value: loc.location,
                    label: loc.pickupTime
                      ? `${loc.location} · ${loc.pickupTime}`
                      : loc.location,
                  })),
                  ...(pickup?.freeTransferPiers ?? []).map((pier) => ({
                    value: pier,
                    label: `Free Transfer from ${pier}`,
                  })),
                ]}
                triggerClassName="w-full rounded-xl border border-[#DCE5E7] bg-white text-sm text-[#18282A]"
                data-testid="tp-pickup-select"
              />

              {!noTransferNeeded && selectedPickupTime && (
                <p className="flex items-center gap-1.5 text-xs text-[#176779] font-medium">
                  <Clock className="h-3.5 w-3.5" />
                  Estimated pickup time: {selectedPickupTime}
                </p>
              )}

              {!noTransferNeeded && pickup && pickup.freeTransferPiers.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0E7A67]" />
                  <span className="text-[11px] font-medium text-[#0E7A67]">
                    Free transfer piers: {pickup.freeTransferPiers.join(", ")}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Private Transfer Toggle */}
          {!noTransferNeeded && pickup && pickup.privateTransferPrice > 0 && (
            <div className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3.5">
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    data-testid="tp-private-transfer-checkbox"
                    checked={isPrivateTransfer}
                    onChange={(e) => onPrivateTransferChange(e.target.checked)}
                    className="h-4 w-4 rounded border-[#CBD5E1] text-[#176779] focus:ring-[#176779]"
                  />
                  <div>
                    <div className="flex items-center gap-1.5">
                      <Car className="h-4 w-4 text-[#176779]" />
                      <span className="text-sm font-semibold text-[#18282A]">
                        Private Transfer
                      </span>
                    </div>
                    <p className="text-xs text-[#74818A]">
                      {fmt(pickup.privateTransferPrice, currency)} per van (1–
                      {pickup.privateTransferMaxPassengers} passengers)
                      {isPrivateTransfer && preview.privateTransferVans > 1
                        ? ` · ${preview.privateTransferVans} vans required`
                        : ""}
                    </p>
                  </div>
                </div>
                <span className="text-sm font-bold text-[#176779] shrink-0">
                  +{fmt(
                    isPrivateTransfer
                      ? preview.privateTransferCharge
                      : pickup.privateTransferPrice,
                    currency
                  )}
                </span>
              </label>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
