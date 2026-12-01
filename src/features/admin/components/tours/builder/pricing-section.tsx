"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { deriveJetskiDisplayPrice } from "@/lib/pricing";
import type {
  AquaThrillConfig,
  AtvPricingConfig,
  BuggyPricingConfig,
  BuilderOptionItem,
  BuilderPackageType,
  BuilderPricingData,
  SireyElephantsConfig,
  TourPackagePricingConfig,
} from "../../../types/product-builder";
import { DEFAULT_SIREY_ELEPHANTS_CONFIG } from "./sirey-programs-section";
import { DEFAULT_AQUATHRILL_CONFIG } from "./aquathrill-boats-section";

export interface PricingSectionProps {
  pricing: BuilderPricingData;
  packages: BuilderOptionItem[];
  packageType?: BuilderPackageType;
  atvPricingConfig?: AtvPricingConfig;
  buggyPricingConfig?: BuggyPricingConfig;
  sireyElephantsConfig?: SireyElephantsConfig;
  aquaThrillConfig?: AquaThrillConfig;
  tourPackagePricing?: TourPackagePricingConfig;
  onChangePricing: (patch: Partial<BuilderPricingData>) => void;
  onChangeAtvPricing?: (patch: Partial<AtvPricingConfig>) => void;
  onChangeBuggyPricing?: (patch: Partial<BuggyPricingConfig>) => void;
  onChangeSireyConfig?: (next: SireyElephantsConfig) => void;
  onChangeAquaThrillConfig?: (next: AquaThrillConfig) => void;
  onChangeTourPackagePricing?: (next: TourPackagePricingConfig) => void;
}

const DEFAULT_ATV_PRICING: AtvPricingConfig = {
  atvCharterPrice: 0,
  adultPrice: 0,
  childPrice: 0,
};

const DEFAULT_BUGGY_PRICING: BuggyPricingConfig = {
  riderPrice: 0,
  adultPassengerPrice: 0,
  childPassengerPrice: 0,
};

export function PricingSection({
  pricing,
  packages,
  packageType = "JETSKI",
  atvPricingConfig,
  buggyPricingConfig,
  sireyElephantsConfig,
  aquaThrillConfig,
  tourPackagePricing,
  onChangePricing,
  onChangeAtvPricing,
  onChangeBuggyPricing,
  onChangeSireyConfig,
  onChangeAquaThrillConfig,
  onChangeTourPackagePricing,
}: PricingSectionProps) {
  const isAtv = packageType === "ATV";
  const isBuggy = packageType === "BUGGY";
  const isSirey = packageType === "SIREY_ELEPHANTS";
  const isAquaThrill = packageType === "AQUATHRILL";
  const isTourPackage = packageType === "TOUR_PACKAGE";
  const isJetski = packageType === "JETSKI";
  const atv = atvPricingConfig ?? DEFAULT_ATV_PRICING;
  const buggy = buggyPricingConfig ?? DEFAULT_BUGGY_PRICING;
  const currency = pricing.currency || "THB";

  if (isTourPackage && onChangeTourPackagePricing) {
    const tp: TourPackagePricingConfig = tourPackagePricing ?? {
      adultPrice: pricing.basePrice || 0,
      childPrice: 0,
      infantPrice: 0,
      freeInfant: true,
      discountedPrice: pricing.discountedPrice ?? null,
      originalPrice: null,
      childAgeRange: "",
      infantAgeRange: "",
      minGuests: 1,
      maxGuests: null,
      languageGuidePrice: null,
      currency,
    };

    const updateTp = (patch: Partial<TourPackagePricingConfig>) =>
      onChangeTourPackagePricing({ ...tp, ...patch, currency });

    return (
      <div className="space-y-6" data-testid="section-tour-package-pricing">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#18282A]">Tour Package Pricing</h2>
          <p className="text-sm text-[#74818A]">
            Configure Adult, Child, and Infant selling prices, age policies, optional discount,
            VAT rate, and optional Language Guide add-on.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              Adult Selling Price ({currency})
            </label>
            <Input
              type="number"
              min={0}
              value={tp.adultPrice}
              onChange={(e) => updateTp({ adultPrice: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              Child Selling Price ({currency})
            </label>
            <Input
              type="number"
              min={0}
              value={tp.childPrice}
              onChange={(e) => updateTp({ childPrice: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              Discounted Adult Price ({currency}, optional)
            </label>
            <Input
              type="number"
              min={0}
              value={tp.discountedPrice ?? ""}
              placeholder="None"
              onChange={(e) =>
                updateTp({
                  discountedPrice:
                    e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              Child Age Range (e.g., 3–10 or 5–10)
            </label>
            <Input
              value={tp.childAgeRange ?? ""}
              placeholder="Configured per package"
              onChange={(e) => updateTp({ childAgeRange: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              Infant Age Range (e.g., 0–2)
            </label>
            <Input
              value={tp.infantAgeRange ?? ""}
              placeholder="Optional"
              onChange={(e) => updateTp({ infantAgeRange: e.target.value })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              Language Guide Add-on ({currency} / day, optional)
            </label>
            <Input
              type="number"
              min={0}
              value={tp.languageGuidePrice ?? ""}
              placeholder="e.g., 1500"
              onChange={(e) =>
                updateTp({
                  languageGuidePrice:
                    e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                })
              }
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">Currency</label>
            <Input
              value={currency}
              maxLength={3}
              onChange={(e) => onChangePricing({ currency: e.target.value.toUpperCase() })}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              VAT Rate (%)
            </label>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={pricing.taxRate ?? 0}
              onChange={(e) =>
                onChangePricing({ taxRate: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs font-medium text-[#18282A]">
              <input
                type="checkbox"
                checked={tp.freeInfant !== false}
                onChange={(e) => updateTp({ freeInfant: e.target.checked })}
              />
              Infants travel free
            </label>
          </div>
        </div>
      </div>
    );
  }

  if (isAquaThrill && onChangeAquaThrillConfig) {
    const aqua = aquaThrillConfig ?? DEFAULT_AQUATHRILL_CONFIG;
    const durations = aqua.durations?.length ? aqua.durations : DEFAULT_AQUATHRILL_CONFIG.durations;
    const boats = aqua.boats?.length ? aqua.boats : DEFAULT_AQUATHRILL_CONFIG.boats;

    const updateBoatPrice = (index: number, patch: Record<string, unknown>) => {
      const nextBoats = boats.map((b, idx) => (idx === index ? { ...b, ...patch } : b));
      onChangeAquaThrillConfig({ ...aqua, durations, boats: nextBoats });
    };

    return (
      <div className="space-y-6" data-testid="section-aquathrill-pricing">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#18282A]">Duration &amp; Boat Pricing</h2>
          <p className="text-sm text-[#74818A]">
            Configure Selling Price, optional Discounted Selling Price, and internal Net Price per
            duration/boat combination. Net Price is strictly internal and never shown to customers.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">Currency</label>
            <Input
              value={currency}
              onChange={(e) => onChangePricing({ currency: e.target.value.toUpperCase() })}
              maxLength={3}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#18282A] mb-1">
              VAT Rate (%) — applied once on taxable subtotal
            </label>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={pricing.taxRate ?? 0}
              onChange={(e) =>
                onChangePricing({ taxRate: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
        </div>

        <div className="space-y-4">
          {boats.map((boat, idx) => {
            const dur = durations.find((d) => d.id === boat.durationId);
            return (
              <div
                key={boat.id}
                className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#18282A]">
                      {boat.boatModel} ({boat.boatLengthFt} FT)
                    </h3>
                    <p className="text-xs text-[#74818A]">
                      {dur?.label ?? boat.durationId} • Maximum Passenger Capacity: {boat.maxPassengers} • Maximum Weight: {boat.maxWeightKg} KG
                    </p>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-[#475569]">
                    <input
                      type="checkbox"
                      checked={boat.vatApplicable !== false}
                      onChange={(e) => updateBoatPrice(idx, { vatApplicable: e.target.checked })}
                    />
                    VAT Applicable
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#18282A] mb-1">
                      Selling Price ({currency})
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={boat.sellingPrice}
                      onChange={(e) =>
                        updateBoatPrice(idx, {
                          sellingPrice: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#18282A] mb-1">
                      Discounted Price ({currency}, optional)
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={boat.discountedPrice ?? ""}
                      placeholder="None"
                      onChange={(e) =>
                        updateBoatPrice(idx, {
                          discountedPrice:
                            e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#18282A] mb-1">
                      Internal Net Price ({currency})
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={boat.netPrice ?? ""}
                      placeholder="Internal only"
                      onChange={(e) =>
                        updateBoatPrice(idx, {
                          netPrice:
                            e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (isSirey && onChangeSireyConfig) {
    const sirey = sireyElephantsConfig ?? DEFAULT_SIREY_ELEPHANTS_CONFIG;
    const programs = sirey.programs?.length
      ? sirey.programs
      : DEFAULT_SIREY_ELEPHANTS_CONFIG.programs;
    const photo = sirey.photography ?? { enabled: true, startingPrice: 300, price: 300 };

    return (
      <div className="space-y-6" data-testid="section-sirey-pricing">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#18282A]">Program-Specific Pricing</h2>
          <p className="text-sm text-[#74818A]">
            Configure Adult and Child Selling Prices (customer-facing) and internal Net Prices per program. Infants (0–3 years) are free; Child is 4–11 years.
          </p>
        </div>

        <div className="space-y-4">
          {programs.map((prog, idx) => (
            <div
              key={prog.id || idx}
              className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-2">
                <h3 className="text-sm font-bold text-[#18282A]">
                  {prog.name || `Program ${idx + 1}`}
                </h3>
                <span className="text-xs text-[#74818A]">{prog.duration}</span>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">
                    Adult Selling ({currency})
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={prog.adultSellingPrice}
                    onChange={(e) =>
                      onChangeSireyConfig({
                        ...sirey,
                        programs: programs.map((p, i) =>
                          i === idx
                            ? { ...p, adultSellingPrice: Math.max(0, Number(e.target.value) || 0) }
                            : p
                        ),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">
                    Child Selling ({currency}, 4–11 yrs)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={prog.childSellingPrice}
                    onChange={(e) =>
                      onChangeSireyConfig({
                        ...sirey,
                        programs: programs.map((p, i) =>
                          i === idx
                            ? { ...p, childSellingPrice: Math.max(0, Number(e.target.value) || 0) }
                            : p
                        ),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#74818A]">
                    Adult Net ({currency}, Internal)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={prog.adultNetPrice ?? ""}
                    onChange={(e) =>
                      onChangeSireyConfig({
                        ...sirey,
                        programs: programs.map((p, i) =>
                          i === idx
                            ? {
                                ...p,
                                adultNetPrice:
                                  e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                              }
                            : p
                        ),
                      })
                    }
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-[#74818A]">
                    Child Net ({currency}, Internal)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={prog.childNetPrice ?? ""}
                    onChange={(e) =>
                      onChangeSireyConfig({
                        ...sirey,
                        programs: programs.map((p, i) =>
                          i === idx
                            ? {
                                ...p,
                                childNetPrice:
                                  e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                              }
                            : p
                        ),
                      })
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Optional Professional Photography Service */}
        <div
          className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-3"
          data-testid="sirey-photography-config"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#18282A]">
                Optional Professional Photography Service
              </h3>
              <p className="text-xs text-[#74818A]">
                Client reference: Available from THB 300. Only added when selected by the customer.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#18282A] cursor-pointer">
              <input
                type="checkbox"
                checked={photo.enabled}
                onChange={(e) =>
                  onChangeSireyConfig({
                    ...sirey,
                    photography: { ...photo, enabled: e.target.checked },
                  })
                }
                className="h-4 w-4 rounded border-[#CBD5E1] accent-[#176779]"
              />
              <span>Enabled</span>
            </label>
          </div>
          {photo.enabled && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#334155]">
                  Photography Selling Price ({currency})
                </label>
                <Input
                  type="number"
                  min={0}
                  value={photo.price}
                  onChange={(e) =>
                    onChangeSireyConfig({
                      ...sirey,
                      photography: { ...photo, price: Math.max(0, Number(e.target.value) || 0) },
                    })
                  }
                />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (isJetski) {
    const derivedDisplayPrice = deriveJetskiDisplayPrice(packages);
    const activeModels = packages.filter((pkg) => pkg.isActive !== false);

    return (
      <div className="space-y-6" data-testid="section-pricing">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#18282A]">Pricing</h2>
          <p className="text-sm text-[#74818A]">
            Jet Ski model selling prices are configured in Step 3 (Jet Ski Models). The package
            starting display price is automatically derived from the lowest active model price.
          </p>
        </div>

        {/* Automatic Package Display Price Summary */}
        <div
          className="rounded-2xl border border-[#E5EAED] bg-white p-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
          data-testid="jetski-derived-display-price"
        >
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-[#18282A]">
              Automatic Package Starting Price
            </h3>
            <p className="text-xs text-[#74818A]">
              Derived automatically from the lowest Selling Price among active Jet Ski models.
            </p>
          </div>
          <div className="rounded-xl bg-[#E8F6F8] px-4 py-2.5 text-right shrink-0">
            <p className="text-[11px] font-medium text-[#125261]">Starting from</p>
            <p className="text-lg font-bold text-[#176779]" data-testid="jetski-starting-price-value">
              {derivedDisplayPrice !== null
                ? `${derivedDisplayPrice.toLocaleString()} ${currency}`
                : "No active model price"}
            </p>
          </div>
        </div>

        {/* Jet Ski Model Prices Summary (Authoritative from Step 3) */}
        <div
          className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-3"
          data-testid="jetski-model-prices-summary"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-[#18282A]">Jet Ski Model Selling Prices</h3>
            <span className="text-xs text-[#74818A]">
              {activeModels.length} active of {packages.length} configured in Step 3
            </span>
          </div>
          {packages.length === 0 ? (
            <p className="text-xs text-[#74818A]">
              No Jet Ski models added yet. Add models in Step 3 to set per-model selling prices.
            </p>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {packages.map((pkg, idx) => {
                const isInactive = pkg.isActive === false;
                return (
                  <div
                    key={pkg.id ?? idx}
                    className="flex items-center justify-between py-2.5 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <div>
                        <p
                          className={`font-medium ${
                            isInactive ? "text-[#94A3B8] line-through" : "text-[#18282A]"
                          }`}
                        >
                          {pkg.name || `Model ${idx + 1}`}
                        </p>
                        {pkg.boatSize && (
                          <p className="text-xs text-[#74818A]">{pkg.boatSize}</p>
                        )}
                      </div>
                      {isInactive && (
                        <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                          Inactive
                        </span>
                      )}
                    </div>
                    <span
                      className={`font-semibold ${
                        isInactive ? "text-[#94A3B8]" : "text-[#176779]"
                      }`}
                    >
                      {pkg.sellingPrice.toLocaleString()} {pkg.currency || currency}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Currency & Tax Settings (preserves backend taxRate rule without duplicating model prices) */}
        <div
          className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4"
          data-testid="jetski-tax-currency-config"
        >
          <h3 className="text-sm font-bold text-[#18282A]">Currency &amp; Tax Settings</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">Currency</label>
              <Input
                value={currency}
                onChange={(e) =>
                  onChangePricing({ currency: e.target.value.toUpperCase().slice(0, 3) })
                }
                placeholder="THB"
                data-testid="input-jetski-currency"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">Tax Rate (%)</label>
              <Input
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={Number.isFinite(pricing.taxRate) ? pricing.taxRate : 0}
                onChange={(e) =>
                  onChangePricing({ taxRate: Math.max(0, Number(e.target.value) || 0) })
                }
                data-testid="input-jetski-tax-rate"
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="section-pricing">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#18282A]">Pricing</h2>
        <p className="text-sm text-[#74818A]">
          {isAtv
            ? "Configure ATV Charter Price, Adult Price, and Child Price separately."
            : isBuggy
              ? "Configure Rider Price, Adult Passenger Price, and Child Passenger Price separately. Rider is optional."
              : "Configure service-level display pricing, currency, and tax rate. Individual Jet Ski model prices are managed in Step 3."}
        </p>
      </div>

      {/* Buggy Separate Pricing Categories */}
      {isBuggy && onChangeBuggyPricing && (
        <div
          className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4"
          data-testid="buggy-pricing-config"
        >
          <h3 className="text-sm font-bold text-[#18282A]">Buggy Package Pricing</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">
                Rider Price ({currency} / Rider)
              </label>
              <Input
                type="number"
                min={0}
                value={Number.isFinite(buggy.riderPrice) ? buggy.riderPrice : 0}
                onChange={(e) =>
                  onChangeBuggyPricing({ riderPrice: Math.max(0, Number(e.target.value) || 0) })
                }
                data-testid="input-buggy-rider-price"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">
                Adult Passenger Price ({currency} / Adult Passenger)
              </label>
              <Input
                type="number"
                min={0}
                value={Number.isFinite(buggy.adultPassengerPrice) ? buggy.adultPassengerPrice : 0}
                onChange={(e) =>
                  onChangeBuggyPricing({
                    adultPassengerPrice: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                data-testid="input-buggy-adult-passenger-price"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">
                Child Passenger Price ({currency} / Child Passenger)
              </label>
              <Input
                type="number"
                min={0}
                value={Number.isFinite(buggy.childPassengerPrice) ? buggy.childPassengerPrice : 0}
                onChange={(e) =>
                  onChangeBuggyPricing({
                    childPassengerPrice: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                data-testid="input-buggy-child-passenger-price"
              />
            </div>
          </div>
          <p className="text-xs text-[#74818A]">
            Formula: (Rider Quantity × Rider Price) + (Adult Passenger Quantity × Adult Passenger Price) + (Child Passenger Quantity × Child Passenger Price). Rider quantity can be 0.
          </p>
        </div>
      )}

      {/* ATV Pricing Fields (3 separate fields, no pricing mode selector) */}
      {isAtv && onChangeAtvPricing && (
        <div
          className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4"
          data-testid="atv-pricing-config"
        >
          <h3 className="text-sm font-bold text-[#18282A]">ATV Package Pricing</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">
                ATV Charter Price ({currency} / ATV) <span className="text-red-500">*</span>
              </label>
              <Input
                type="number"
                min={0}
                value={Number.isFinite(atv.atvCharterPrice) ? atv.atvCharterPrice : 0}
                onChange={(e) =>
                  onChangeAtvPricing({ atvCharterPrice: Math.max(0, Number(e.target.value) || 0) })
                }
                data-testid="input-atv-charter-price"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">
                Adult Price ({currency} / Person)
              </label>
              <Input
                type="number"
                min={0}
                value={Number.isFinite(atv.adultPrice) ? atv.adultPrice : 0}
                onChange={(e) =>
                  onChangeAtvPricing({ adultPrice: Math.max(0, Number(e.target.value) || 0) })
                }
                data-testid="input-atv-adult-price"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#334155]">
                Child Price ({currency} / Person)
              </label>
              <Input
                type="number"
                min={0}
                value={Number.isFinite(atv.childPrice) ? atv.childPrice : 0}
                onChange={(e) =>
                  onChangeAtvPricing({ childPrice: Math.max(0, Number(e.target.value) || 0) })
                }
                data-testid="input-atv-child-price"
              />
            </div>
          </div>
          <p className="text-xs text-[#74818A]">
            Formula: (ATV Quantity × ATV Charter Price) + (Adult Quantity × Adult Price) + (Child Quantity × Child Price)
          </p>
        </div>
      )}

      {/* Service-Level Pricing */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#18282A]">Service-Level Pricing</h3>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#334155]">Currency</label>
            <Input
              value={pricing.currency || "THB"}
              onChange={(e) =>
                onChangePricing({ currency: e.target.value.toUpperCase().slice(0, 3) })
              }
              placeholder="THB"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#334155]">
              Base Display Price
            </label>
            <Input
              type="number"
              min={0}
              value={Number.isFinite(pricing.basePrice) ? pricing.basePrice : 0}
              onChange={(e) =>
                onChangePricing({ basePrice: Math.max(0, Number(e.target.value) || 0) })
              }
              data-testid="input-base-price"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#334155]">
              Discounted Price (optional)
            </label>
            <Input
              type="number"
              min={0}
              value={pricing.discountedPrice ?? ""}
              onChange={(e) =>
                onChangePricing({
                  discountedPrice:
                    e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                })
              }
              placeholder="Optional"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#334155]">Tax Rate (%)</label>
            <Input
              type="number"
              min={0}
              max={100}
              step="0.1"
              value={Number.isFinite(pricing.taxRate) ? pricing.taxRate : 0}
              onChange={(e) =>
                onChangePricing({ taxRate: Math.max(0, Number(e.target.value) || 0) })
              }
            />
          </div>
        </div>
      </div>

      {/* Package Option Prices Summary */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#18282A]">Package Option Selling Prices</h3>
          <span className="text-xs text-[#74818A]">Configured in Step 3 (Jet Ski Models)</span>
        </div>
        {packages.length === 0 ? (
          <p className="text-xs text-[#74818A]">
            No model options added yet. Add options in Step 3 to set per-model selling prices.
          </p>
        ) : (
          <div className="divide-y divide-[#F1F5F9]">
            {packages.map((pkg, idx) => (
              <div
                key={pkg.id ?? idx}
                className="flex items-center justify-between py-2.5 text-sm"
              >
                <div>
                  <p className="font-medium text-[#18282A]">
                    {pkg.name || `Option ${idx + 1}`}
                  </p>
                  {pkg.boatSize && (
                    <p className="text-xs text-[#74818A]">{pkg.boatSize}</p>
                  )}
                </div>
                <span className="font-semibold text-[#176779]">
                  {pkg.sellingPrice.toLocaleString()} {pkg.currency || pricing.currency || "THB"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
