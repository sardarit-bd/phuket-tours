"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import type {
  AtvPricingConfig,
  BuilderOptionItem,
  BuilderPackageType,
  BuilderPricingData,
} from "../../../types/product-builder";

export interface PricingSectionProps {
  pricing: BuilderPricingData;
  packages: BuilderOptionItem[];
  packageType?: BuilderPackageType;
  atvPricingConfig?: AtvPricingConfig;
  onChangePricing: (patch: Partial<BuilderPricingData>) => void;
  onChangeAtvPricing?: (patch: Partial<AtvPricingConfig>) => void;
}

const DEFAULT_ATV_PRICING: AtvPricingConfig = {
  atvCharterPrice: 0,
  adultPrice: 0,
  childPrice: 0,
};

export function PricingSection({
  pricing,
  packages,
  packageType = "JETSKI",
  atvPricingConfig,
  onChangePricing,
  onChangeAtvPricing,
}: PricingSectionProps) {
  const isAtv = packageType === "ATV";
  const atv = atvPricingConfig ?? DEFAULT_ATV_PRICING;
  const currency = pricing.currency || "THB";

  return (
    <div className="space-y-6" data-testid="section-pricing">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#18282A]">Pricing</h2>
        <p className="text-sm text-[#74818A]">
          {isAtv
            ? "Configure ATV Charter Price, Adult Price, and Child Price separately."
            : "Configure service-level display pricing, currency, and tax rate. Individual Jet Ski model prices are managed in Step 3."}
        </p>
      </div>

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
