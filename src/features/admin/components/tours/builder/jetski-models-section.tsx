"use client";

import * as React from "react";
import { useIsAdminRole } from "@/features/auth/hooks/use-is-admin";
import { Plus, Trash2, ArrowUp, ArrowDown, Lock, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";
import type {
  BuilderOptionItem,
  BuilderPackageType,
  JetskiInsuranceConfig,
  JetskiInsurancePricingBasis,
} from "../../../types/product-builder";
import { DurationPickerField } from "@/features/tours/components/duration-picker-field";

export const DEFAULT_JETSKI_INSURANCE_CONFIG: JetskiInsuranceConfig = {
  enabled: false,
  price: 1000,
  maxCoverage: 50000,
  pricingBasis: "PER_JETSKI",
  currency: "THB",
  description: "Optional damage coverage up to THB 50,000 for accidental Jet Ski damage.",
};

export interface JetskiModelsSectionProps {
  packages: BuilderOptionItem[];
  defaultCurrency?: string;
  packageType?: BuilderPackageType;
  insuranceConfig?: JetskiInsuranceConfig;
  onChangeInsuranceConfig?: (config: JetskiInsuranceConfig) => void;
  onChange: (packages: BuilderOptionItem[]) => void;
}

export function JetskiModelsSection({
  packages,
  defaultCurrency = "THB",
  packageType = "JETSKI",
  insuranceConfig,
  onChangeInsuranceConfig,
  onChange,
}: JetskiModelsSectionProps) {
  const isAdmin = useIsAdminRole();
  const isAtv = packageType === "ATV";
  const isBuggy = packageType === "BUGGY";
  const isTourPackage = packageType === "TOUR_PACKAGE";
  const isJetski = !isAtv && !isBuggy && !isTourPackage;
  const handleAdd = () => {
    const next: BuilderOptionItem = {
      name: "",
      boatSize: "",
      description: "",
      durationMinutes: isAtv || isBuggy ? 60 : 180,
      minPax: 1,
      maxCapacity: 2,
      ...(isJetski ? { maxWeightKg: null } : {}),
      sellingPrice: 0,
      netPrice: null,
      currency: defaultCurrency || "THB",
      isActive: true,
      sortOrder: packages.length,
    };
    onChange([...packages, next]);
  };

  const handleUpdate = (idx: number, patch: Partial<BuilderOptionItem>) => {
    onChange(packages.map((pkg, i) => (i === idx ? { ...pkg, ...patch } : pkg)));
  };

  const handleRemove = (idx: number) => {
    onChange(
      packages
        .filter((_, i) => i !== idx)
        .map((pkg, i) => ({ ...pkg, sortOrder: i }))
    );
  };

  const handleMove = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= packages.length) return;
    const copy = [...packages];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    onChange(copy.map((pkg, i) => ({ ...pkg, sortOrder: i })));
  };

  return (
    <div className="space-y-6" data-testid="section-jetski-models">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#18282A]">
            {isAtv
              ? "ATV Configuration"
              : isBuggy
                ? "Buggy Configuration"
                : isTourPackage
                  ? "Tour Options"
                  : "Jet Ski Models"}
          </h2>
          <p className="text-sm text-[#74818A]">
            {isAtv
              ? "Configure ATV models, engine capacity, duration, guest capacity per ATV, and charter pricing."
              : isBuggy
                ? "Configure Buggy models, engine capacity, duration, maximum seating capacity, and option details."
                : isTourPackage
                  ? "Add configurable tour options, durations, guest capacities and selling prices."
                  : "Add the Jet Ski models or package options guests can choose from. Existing option IDs are preserved on publish."}
          </p>
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          data-testid="add-option-button"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>
            {isAtv
              ? "Add ATV Option"
              : isBuggy
                ? "Add Buggy Option"
                : isTourPackage
                  ? "Add Tour Option"
                  : "Add Model Option"}
          </span>
        </Button>
      </div>

      {packages.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#334155]">
            {isAtv
              ? "No ATV options added yet."
              : isBuggy
                ? "No Buggy options added yet."
                : isTourPackage
                  ? "No tour options added yet."
                  : "No Jet Ski models added yet."}
          </p>
          <p className="mt-1 text-xs text-[#74818A]">
            {isAtv
              ? "Add at least one ATV option with its model/engine capacity, duration, max guests per ATV, and charter price."
              : isBuggy
                ? "Add at least one Buggy option with its model/engine capacity, duration, and maximum seating capacity."
                : isTourPackage
                  ? "Add configurable tour options, durations, guest capacities and selling prices."
                  : "Add at least one model option with its duration, passenger capacity, and selling price."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {packages.map((pkg, idx) => (
            <div
              key={pkg.id ?? `model-${idx}`}
              data-testid={`option-card-${idx}`}
              data-package-id={pkg.id ?? undefined}
              className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-4"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-[#F1F5F9] pb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F6F8] text-xs font-bold text-[#176779] shrink-0">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-semibold text-[#18282A] break-words">
                    {pkg.name.trim() ||
                      (isTourPackage ? `Tour Option ${idx + 1}` : `Model Option ${idx + 1}`)}
                  </span>
                  {pkg.id && !isJetski && !isBuggy && (
                    <span
                      data-testid={`option-id-badge-${idx}`}
                      className="rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-mono text-[#74818A] shrink-0"
                    >
                      ID: {pkg.id}
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-1 sm:pt-0">
                  <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#475569] cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={pkg.isActive}
                      onChange={(e) => handleUpdate(idx, { isActive: e.target.checked })}
                      className="h-4 w-4 rounded border-[#CBD5E1] accent-[#176779] cursor-pointer"
                    />
                    <span>Active</span>
                  </label>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move option up"
                      className="rounded-lg border border-[#E5EAED] p-1.5 text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, 1)}
                      disabled={idx === packages.length - 1}
                      aria-label="Move option down"
                      className="rounded-lg border border-[#E5EAED] p-1.5 text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemove(idx)}
                      aria-label="Remove option"
                      data-testid={`remove-option-${idx}`}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {/* Option Name */}
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[#334155]">
                    {isAtv
                      ? "ATV Option Name"
                      : isBuggy
                        ? "Buggy Option Name"
                        : isTourPackage
                          ? "Tour Option Name"
                          : "Option Name"}{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={pkg.name}
                    onChange={(e) => handleUpdate(idx, { name: e.target.value })}
                    placeholder={
                      isAtv
                        ? "e.g., ATV 1 Hour Tour"
                        : isBuggy
                          ? "e.g., Buggy 1 Hour Safari"
                          : isTourPackage
                            ? "e.g., Full Day Join Speedboat Tour"
                            : "e.g., Yamaha 1100 Single/Double"
                    }
                    data-testid={`option-name-${idx}`}
                    className="w-full"
                  />
                </div>

                {/* Vehicle / Jet Ski Model */}
                {!isTourPackage && (
                  <div className="space-y-1.5 min-w-0">
                    <label className="block text-xs font-semibold text-[#334155]">
                      {isAtv
                        ? "ATV Model / Engine Capacity"
                        : isBuggy
                          ? "Buggy Model / Engine Capacity"
                          : "Jet Ski Model"}
                    </label>
                    <Input
                      value={pkg.boatSize ?? ""}
                      onChange={(e) => handleUpdate(idx, { boatSize: e.target.value })}
                      placeholder={
                        isAtv
                          ? "e.g., 200cc Automatic ATV"
                          : isBuggy
                            ? "e.g., 600cc Off-Road Buggy"
                            : "e.g., Yamaha VX 1100 / Sea-Doo GTX"
                      }
                      className="w-full"
                    />
                  </div>
                )}

                {/* Duration */}
                <div className="space-y-1.5 min-w-0">
                  <DurationPickerField
                    id={`pkg-duration-${idx}`}
                    label={
                      isAtv
                        ? "ATV Duration"
                        : isBuggy
                          ? "Buggy Duration"
                          : isTourPackage
                            ? "Option Duration"
                            : "Jet Ski Duration"
                    }
                    description={
                      isTourPackage
                        ? "Duration for this specific tour option (e.g., 4 Hours, 1 Day)."
                        : isAtv
                          ? "Rental or safari duration per ATV (e.g., 30 Minutes, 1 Hour)."
                          : isBuggy
                            ? "Rental or safari duration per Buggy (e.g., 30 Minutes, 1 Hour, 2 Hours)."
                            : "Rental or safari duration per Jet Ski (e.g., 1 Hour, 3 Hours, 4 Hours)."
                    }
                    value={pkg.durationMinutes ?? (isTourPackage ? 480 : 180)}
                    allowedUnits={isTourPackage || isJetski ? ["Hours", "Days"] : ["Minutes", "Hours"]}
                    defaultUnit={isTourPackage ? "Hours" : "Hours"}
                    showPreviewBadge={!isJetski && !isBuggy}
                    onChange={({ minutes }) => handleUpdate(idx, { durationMinutes: minutes })}
                  />
                </div>

                {/* Minimum Passengers */}
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[#334155]">
                    {isTourPackage ? "Minimum Guests (optional)" : "Minimum Passengers"}
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={pkg.minPax ?? 1}
                    onChange={(e) =>
                      handleUpdate(idx, { minPax: Math.max(1, Number(e.target.value) || 1) })
                    }
                    className="w-full"
                  />
                </div>

                {/* Maximum Passenger Capacity */}
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[#334155]">
                    {isAtv
                      ? "Max Guests per ATV"
                      : isBuggy
                        ? "Max Guests per Buggy"
                        : isTourPackage
                          ? "Maximum Guests (optional)"
                          : "Maximum Passenger Capacity"}
                  </label>
                  <Input
                    type="number"
                    min={1}
                    value={pkg.maxCapacity ?? 2}
                    onChange={(e) =>
                      handleUpdate(idx, { maxCapacity: Math.max(1, Number(e.target.value) || 2) })
                    }
                    className="w-full"
                  />
                </div>

                {/* Maximum Weight Capacity (kg) — Jet Ski only */}
                {isJetski && (
                  <div className="space-y-1.5 min-w-0">
                    <label
                      htmlFor={`pkg-max-weight-${idx}`}
                      className="block text-xs font-semibold text-[#334155]"
                    >
                      Maximum Weight Capacity (kg)
                    </label>
                    <Input
                      id={`pkg-max-weight-${idx}`}
                      type="number"
                      min={1}
                      step="1"
                      value={
                        pkg.maxWeightKg != null && Number.isFinite(pkg.maxWeightKg) && pkg.maxWeightKg > 0
                          ? pkg.maxWeightKg
                          : ""
                      }
                      onChange={(e) => {
                        const raw = e.target.value.trim();
                        if (raw === "") {
                          handleUpdate(idx, { maxWeightKg: null });
                          return;
                        }
                        const parsed = Number(raw);
                        handleUpdate(idx, {
                          maxWeightKg: Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed) : null,
                        });
                      }}
                      placeholder="Optional (e.g., 200)"
                      data-testid={`option-max-weight-${idx}`}
                      className="w-full"
                    />
                  </div>
                )}

                {/* Selling Price */}
                <div className="space-y-1.5 min-w-0">
                  <label className="block text-xs font-semibold text-[#334155]">
                    {isAtv
                      ? `ATV Charter Price (${pkg.currency || "THB"})`
                      : isBuggy
                        ? `Buggy Price (${pkg.currency || "THB"})`
                        : `Selling Price (${pkg.currency || "THB"})`}{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={Number.isFinite(pkg.sellingPrice) ? pkg.sellingPrice : 0}
                    onChange={(e) =>
                      handleUpdate(idx, { sellingPrice: Math.max(0, Number(e.target.value) || 0) })
                    }
                    data-testid={`option-price-${idx}`}
                    className="w-full"
                  />
                </div>

                {/* Internal Cost — ADMIN only */}
                {isAdmin && !isTourPackage && (
                  <div className="space-y-1.5 min-w-0">
                    <label className="flex items-center gap-1 text-xs font-semibold text-[#74818A]">
                      <Lock className="h-3 w-3 text-[#176779] shrink-0" />
                      <span>Internal Cost (Admin-only)</span>
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={pkg.netPrice ?? ""}
                      onChange={(e) =>
                        handleUpdate(idx, {
                          netPrice: e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                        })
                      }
                      placeholder="Optional net cost"
                      className="w-full"
                    />
                  </div>
                )}

                {/* Model Specifications & Rider Notes */}
                <div className={`space-y-1.5 min-w-0 ${isTourPackage ? "md:col-span-2 xl:col-span-3" : "md:col-span-2 xl:col-span-2"}`}>
                  <label className="block text-xs font-semibold text-[#334155]">
                    {isTourPackage
                      ? "Option Description"
                      : isBuggy
                        ? "Buggy Specifications & Rider Notes"
                        : isAtv
                          ? "ATV Specifications & Rider Notes"
                          : "Model Specifications & Rider Notes"}
                  </label>
                  <Input
                    value={pkg.description ?? ""}
                    onChange={(e) => handleUpdate(idx, { description: e.target.value })}
                    placeholder={
                      isTourPackage
                        ? "e.g., Includes snorkeling equipment, buffet lunch, and island transfers"
                        : "e.g., 1,049cc TR-1 High Output, great for solo or couples"
                    }
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Jet Ski Damage Insurance Configuration (strictly JETSKI only) */}
      {packageType === "JETSKI" && onChangeInsuranceConfig && (() => {
        const ins: JetskiInsuranceConfig = {
          ...DEFAULT_JETSKI_INSURANCE_CONFIG,
          ...(insuranceConfig ?? {}),
        };
        const updateIns = (patch: Partial<JetskiInsuranceConfig>) =>
          onChangeInsuranceConfig({ ...ins, ...patch });

        return (
          <div
            data-testid="jetski-insurance-config-section"
            className="rounded-2xl border border-[#DCE6E9] bg-[#F8FAFB] p-5 space-y-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#176779] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#18282A]">
                    Jet Ski Damage Insurance
                  </h3>
                  <p className="text-xs text-[#74818A]">
                    Optional accidental damage protection offered exclusively for Jet Ski packages.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#18282A] cursor-pointer">
                <input
                  type="checkbox"
                  checked={ins.enabled}
                  onChange={(e) => updateIns({ enabled: e.target.checked })}
                  data-testid="jetski-insurance-enabled-toggle"
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>{ins.enabled ? "Enabled" : "Disabled"}</span>
              </label>
            </div>

            {ins.enabled && (
              <div className="space-y-4 border-t border-[#E5EAED] pt-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#334155]">
                      Insurance Price ({defaultCurrency || "THB"})
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={ins.price}
                      onChange={(e) =>
                        updateIns({ price: Math.max(0, Number(e.target.value) || 0) })
                      }
                      data-testid="jetski-insurance-price-input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#334155]">
                      Max Damage Coverage ({defaultCurrency || "THB"})
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={ins.maxCoverage}
                      onChange={(e) =>
                        updateIns({ maxCoverage: Math.max(0, Number(e.target.value) || 0) })
                      }
                      data-testid="jetski-insurance-coverage-input"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-[#334155]">
                      Pricing Basis
                    </label>
                    <CustomSelect<JetskiInsurancePricingBasis>
                      value={ins.pricingBasis === "PER_BOOKING" ? "PER_BOOKING" : "PER_JETSKI"}
                      onChange={(val) => updateIns({ pricingBasis: val })}
                      options={
                        [
                          { value: "PER_JETSKI", label: "Per Jet Ski" },
                          { value: "PER_BOOKING", label: "Per Booking" },
                        ] as SelectOption<JetskiInsurancePricingBasis>[]
                      }
                      aria-label="Pricing Basis"
                      data-testid="jetski-insurance-basis-select"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
}
