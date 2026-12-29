"use client";

import * as React from "react";
import { useIsAdminRole } from "@/features/auth/hooks/use-is-admin";
import { Input } from "@/components/ui/input";
import { CustomSelect } from "@/components/ui/custom-select";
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
  const isAdmin = useIsAdminRole();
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
          {isAdmin && (
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">
                Adult Net Cost ({currency}){" "}
                <span className="text-[10px] font-medium text-amber-600">(Admin Internal)</span>
              </label>
              <Input
                type="number"
                min={0}
                placeholder="Optional adult operator net cost"
                data-testid="input-tour-package-net-price"
                value={pricing.netPrice ?? ""}
                onChange={(e) =>
                  onChangePricing({
                    netPrice: e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
              {pricing.netPrice != null && (
                <p className="mt-1 text-[11px] font-medium text-emerald-700">
                  Adult Gross Profit: {currency}{" "}
                  {Math.round((tp.adultPrice - pricing.netPrice) * 100) / 100}
                </p>
              )}
            </div>
          )}
          {isAdmin && Number(tp.childPrice) > 0 && (
            <div>
              <label className="block text-xs font-semibold text-[#18282A] mb-1">
                Child Net Cost ({currency}){" "}
                <span className="text-[10px] font-medium text-amber-600">(Admin Internal)</span>
              </label>
              <Input
                type="number"
                min={0}
                placeholder="Optional child operator net cost"
                data-testid="input-tour-package-net-price-child"
                value={pricing.netPriceChild ?? ""}
                onChange={(e) =>
                  onChangePricing({
                    netPriceChild:
                      e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
              {pricing.netPriceChild != null ? (
                <p className="mt-1 text-[11px] font-medium text-emerald-700">
                  Child Gross Profit: {currency}{" "}
                  {Math.round((tp.childPrice - pricing.netPriceChild) * 100) / 100}
                </p>
              ) : tp.childPrice > 0 ? (
                <p className="mt-1 text-[11px] font-medium text-amber-600">
                  Missing Child Net Cost (bookings with children will have no net snapshot)
                </p>
              ) : null}
            </div>
          )}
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
                {isAdmin && (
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
                )}
                {isAdmin && (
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
                )}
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

      {/* Buggy Authoritative Option-Based Pricing Summary */}
      {isBuggy && (
        <div
          className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4"
          data-testid="buggy-pricing-config"
        >
          <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3">
            <div>
              <h3 className="text-base font-bold text-[#18282A]">Buggy Option Pricing</h3>
              <p className="text-xs text-[#74818A] mt-0.5">
                Pricing is managed directly per Buggy option in Step 3 (Buggy Configuration).
              </p>
            </div>
            {(() => {
              const activePrices = packages
                .filter((p) => p.isActive !== false && Number(p.sellingPrice) > 0)
                .map((p) => Number(p.sellingPrice));
              return activePrices.length > 0 ? (
                <span className="rounded-full bg-[#E8F6F8] px-3 py-1 text-xs font-bold text-[#176779]">
                  From {currency} {Math.min(...activePrices).toLocaleString()}
                </span>
              ) : null;
            })()}
          </div>

          {packages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFB] px-4 py-6 text-center text-xs text-[#74818A]">
              No Buggy options configured yet. Add Buggy options and selling prices in Step 3 (Buggy Configuration).
            </div>
          ) : (
            <div className="divide-y divide-[#F1F5F9]">
              {packages.map((pkg, idx) => (
                <div
                  key={pkg.id ?? idx}
                  className="flex items-center justify-between gap-3 py-2.5 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#18282A] truncate">
                      {pkg.name || `Option ${idx + 1}`}
                      {pkg.isActive === false && (
                        <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          Inactive
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-[#74818A]">
                      {[
                        pkg.boatSize,
                        pkg.durationMinutes ? `${pkg.durationMinutes} min` : null,
                        pkg.maxCapacity ? `Up to ${pkg.maxCapacity} guests` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <span className="font-bold text-[#176779] shrink-0">
                    {Number(pkg.sellingPrice).toLocaleString()} {pkg.currency || currency}
                  </span>
                </div>
              ))}
            </div>
          )}

          {onChangeBuggyPricing && (
            <div className="border-t border-[#EEF2F3] pt-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#64748B]">
                Rider &amp; Passenger Pricing
              </h4>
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
                      onChangeBuggyPricing({
                        riderPrice: Math.max(0, Number(e.target.value) || 0),
                      })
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
                Formula: (Buggy Option Selling Price × Buggies) + (Rider Price × Riders) + (Adult Passenger Price × Adult Passengers) + (Child Passenger Price × Child Passengers).
              </p>
            </div>
          )}
        </div>
      )}

      {/* ATV Pricing Fields */}
      {isAtv && onChangeAtvPricing && (
        <div
          className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-6"
          data-testid="atv-pricing-config"
        >
          {/* Header */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#EEF2F3] pb-4">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-[#18282A]">ATV Package Pricing</h3>
              <p className="text-xs text-[#74818A]">
                Configure duration, Driver price, Passenger price, and Route/Experience.
              </p>
            </div>
            <button
              type="button"
              data-testid="add-atv-duration-option"
              onClick={() =>
                onChangeAtvPricing({
                  durationOptions: [
                    ...(atv.durationOptions || []),
                    {
                      id: `atv-dur-${Date.now()}`,
                      durationValue: 60,
                      durationUnit: "MINUTES",
                      driverPrice: 0,
                      passengerPrice: 0,
                      routeDescription: "",
                      isActive: true,
                    },
                  ],
                })
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#176779] px-3.5 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#125261] cursor-pointer shrink-0"
            >
              + Add Duration Option
            </button>
          </div>

          {/* Duration-Based Pricing Options Table / Cards */}
          <div
            className={
              (atv.durationOptions || []).length > 0
                ? "space-y-3"
                : "space-y-3 border-b border-[#EEF2F3] pb-5"
            }
            data-testid="atv-duration-options-table"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                Duration-Based Pricing Options ({(atv.durationOptions || []).length})
              </span>
            </div>

            {(atv.durationOptions || []).length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFB] px-4 py-6 text-center text-xs text-[#74818A]">
                No duration pricing options configured yet. Click{" "}
                <span className="font-semibold text-[#18282A]">+ Add Duration Option</span> to create one.
              </div>
            ) : (
              <div className="rounded-xl border border-[#E5EAED] bg-white">
                {/* Desktop Column Headings */}
                <div className="hidden xl:grid xl:grid-cols-[152px_106px_106px_minmax(160px,1fr)_84px_62px] items-center gap-2.5 rounded-t-xl border-b border-[#E5EAED] bg-[#F8FAFB] px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <div>Duration</div>
                  <div>Driver ({currency})</div>
                  <div>Passenger ({currency})</div>
                  <div>Route / Experience</div>
                  <div className="text-center">Status</div>
                  <div className="text-right">Action</div>
                </div>

                {/* Option Rows */}
                <div className="divide-y divide-[#EEF2F3]">
                  {(atv.durationOptions || []).map((opt, idx) => (
                    <div
                      key={opt.id || idx}
                      data-testid={`atv-duration-row-${idx}`}
                      className="p-4 xl:px-3 xl:py-3 transition-colors hover:bg-[#FAFDFE] last:rounded-b-xl"
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[152px_106px_106px_minmax(160px,1fr)_84px_62px] xl:gap-2.5 xl:items-center">
                        {/* Duration + Custom Unit Select */}
                        <div className="space-y-1 xl:space-y-0">
                          <label className="block text-[11px] font-semibold text-[#64748B] xl:hidden">
                            Duration
                          </label>
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min={0.5}
                              step="0.5"
                              aria-label="Duration value"
                              placeholder="60"
                              value={opt.durationValue}
                              onChange={(e) => {
                                const next = [...(atv.durationOptions || [])];
                                next[idx] = { ...opt, durationValue: Number(e.target.value) || 0 };
                                onChangeAtvPricing({ durationOptions: next });
                              }}
                              className="h-9 w-[58px] shrink-0 rounded-lg border border-[#D5DDE2] bg-white px-2 text-xs font-medium text-[#18282A] tabular-nums focus:border-[#176779] focus:outline-none focus:ring-1 focus:ring-[#176779]/20"
                            />
                            <CustomSelect<"MINUTES" | "HOURS">
                              aria-label="Duration unit"
                              data-testid={`atv-duration-unit-${idx}`}
                              size="sm"
                              usePortal
                              value={opt.durationUnit}
                              options={[
                                { value: "MINUTES", label: "Minutes" },
                                { value: "HOURS", label: "Hours" },
                              ]}
                              onChange={(val) => {
                                const next = [...(atv.durationOptions || [])];
                                next[idx] = {
                                  ...opt,
                                  durationUnit: val,
                                };
                                onChangeAtvPricing({ durationOptions: next });
                              }}
                              className="flex-1 min-w-[86px]"
                              triggerClassName="h-9 rounded-lg border-[#D5DDE2] px-2 text-xs font-medium text-[#334155]"
                            />
                          </div>
                        </div>

                        {/* Driver Price */}
                        <div className="space-y-1 xl:space-y-0">
                          <label className="block text-[11px] font-semibold text-[#64748B] xl:hidden">
                            Driver Price ({currency})
                          </label>
                          <div className="relative flex items-center">
                            <span className="pointer-events-none absolute left-2 text-[10px] font-semibold text-[#94A3B8]">
                              {currency}
                            </span>
                            <input
                              type="number"
                              min={0}
                              aria-label={`Driver Price (${currency})`}
                              placeholder="0"
                              value={opt.driverPrice}
                              onChange={(e) => {
                                const next = [...(atv.durationOptions || [])];
                                next[idx] = { ...opt, driverPrice: Math.max(0, Number(e.target.value) || 0) };
                                onChangeAtvPricing({ durationOptions: next });
                              }}
                              className="h-9 w-full rounded-lg border border-[#D5DDE2] bg-white pl-9 pr-2 text-xs font-semibold text-[#18282A] tabular-nums focus:border-[#176779] focus:outline-none focus:ring-1 focus:ring-[#176779]/20"
                            />
                          </div>
                        </div>

                        {/* Passenger Price */}
                        <div className="space-y-1 xl:space-y-0">
                          <label className="block text-[11px] font-semibold text-[#64748B] xl:hidden">
                            Passenger Price ({currency})
                          </label>
                          <div className="relative flex items-center">
                            <span className="pointer-events-none absolute left-2 text-[10px] font-semibold text-[#94A3B8]">
                              {currency}
                            </span>
                            <input
                              type="number"
                              min={0}
                              aria-label={`Passenger Price (${currency})`}
                              placeholder="0"
                              value={opt.passengerPrice}
                              onChange={(e) => {
                                const next = [...(atv.durationOptions || [])];
                                next[idx] = {
                                  ...opt,
                                  passengerPrice: Math.max(0, Number(e.target.value) || 0),
                                };
                                onChangeAtvPricing({ durationOptions: next });
                              }}
                              className="h-9 w-full rounded-lg border border-[#D5DDE2] bg-white pl-9 pr-2 text-xs font-semibold text-[#18282A] tabular-nums focus:border-[#176779] focus:outline-none focus:ring-1 focus:ring-[#176779]/20"
                            />
                          </div>
                        </div>

                        {/* Route / Experience */}
                        <div className="space-y-1 sm:col-span-2 xl:col-span-1 xl:space-y-0">
                          <label className="block text-[11px] font-semibold text-[#64748B] xl:hidden">
                            Route / Experience
                          </label>
                          <input
                            type="text"
                            aria-label="Route / Experience"
                            placeholder="e.g. Big Buddha + Sea View + Jungle"
                            value={opt.routeDescription || ""}
                            onChange={(e) => {
                              const next = [...(atv.durationOptions || [])];
                              next[idx] = { ...opt, routeDescription: e.target.value };
                              onChangeAtvPricing({ durationOptions: next });
                            }}
                            className="h-9 w-full rounded-lg border border-[#D5DDE2] bg-white px-2.5 text-xs text-[#18282A] placeholder:text-[#94A3B8] focus:border-[#176779] focus:outline-none focus:ring-1 focus:ring-[#176779]/20"
                          />
                        </div>

                        {/* Status */}
                        <div className="flex items-center justify-between sm:justify-start xl:justify-center pt-1 xl:pt-0">
                          <span className="text-[11px] font-semibold text-[#64748B] xl:hidden">
                            Status
                          </span>
                          <label className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E5EAED] bg-[#F8FAFB] px-2.5 py-1 text-xs font-medium text-[#334155] cursor-pointer select-none">
                            <input
                              type="checkbox"
                              checked={opt.isActive}
                              onChange={(e) => {
                                const next = [...(atv.durationOptions || [])];
                                next[idx] = { ...opt, isActive: e.target.checked };
                                onChangeAtvPricing({ durationOptions: next });
                              }}
                              className="h-3.5 w-3.5 rounded border-[#CBD5E1] accent-[#176779] cursor-pointer shrink-0"
                            />
                            <span className={opt.isActive ? "text-[#176779]" : "text-[#94A3B8]"}>
                              {opt.isActive ? "Active" : "Off"}
                            </span>
                          </label>
                        </div>

                        {/* Action */}
                        <div className="flex items-center justify-end pt-1 xl:pt-0">
                          <button
                            type="button"
                            onClick={() => {
                              const next = (atv.durationOptions || []).filter((_, i) => i !== idx);
                              onChangeAtvPricing({ durationOptions: next });
                            }}
                            className="whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          {!(atv.durationOptions && atv.durationOptions.length > 0) && (
            <>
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
            </>
          )}
        </div>
      )}

      {/* Service-Level Pricing (hidden for duration-based ATV and option-based Buggy packages) */}
      {!(isAtv && atv.durationOptions && atv.durationOptions.length > 0) && !isBuggy && (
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
      )}

      {/* Package Option Prices Summary (hidden for duration-based ATV and option-based Buggy packages) */}
      {!(isAtv && atv.durationOptions && atv.durationOptions.length > 0) && !isBuggy && (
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
      )}
    </div>
  );
}
