"use client";

import * as React from "react";
import { Plus, Trash2, Anchor } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CustomSelect } from "@/components/ui/custom-select";
import type {
  AquaThrillBoatOption,
  AquaThrillConfig,
  AquaThrillDurationOption,
} from "../../../types/product-builder";

export const DEFAULT_AQUATHRILL_CONFIG: AquaThrillConfig = {
  currency: "THB",
  durations: [
    {
      id: "1h",
      label: "1 Hour (Fun & Easy Escape)",
      durationMinutes: 60,
      transferMode: "SELF_TRANSFER",
      isActive: true,
    },
    {
      id: "2h",
      label: "2 Hours (Explore More)",
      durationMinutes: 120,
      transferMode: "SELF_TRANSFER",
      isActive: true,
    },
    {
      id: "4h",
      label: "4 Hours (Adventure / Half Day Trip)",
      durationMinutes: 240,
      transferMode: "HOTEL_TRANSFER",
      isActive: true,
    },
  ],
  boats: [
    {
      id: "1h-12ft",
      durationId: "1h",
      boatModel: "Aquathrill 12 FT",
      boatLengthFt: 12,
      minPax: 1,
      maxPassengers: 2,
      maxWeightKg: 200,
      sellingPrice: 3500,
      discountedPrice: null,
      netPrice: 2800,
      currency: "THB",
      vatApplicable: true,
      isActive: true,
    },
    {
      id: "2h-12ft",
      durationId: "2h",
      boatModel: "Aquathrill 12 FT",
      boatLengthFt: 12,
      minPax: 1,
      maxPassengers: 2,
      maxWeightKg: 200,
      sellingPrice: 5500,
      discountedPrice: null,
      netPrice: 4400,
      currency: "THB",
      vatApplicable: true,
      isActive: true,
    },
    {
      id: "4h-12ft",
      durationId: "4h",
      boatModel: "Aquathrill 12 FT",
      boatLengthFt: 12,
      minPax: 1,
      maxPassengers: 2,
      maxWeightKg: 200,
      sellingPrice: 9900,
      discountedPrice: null,
      netPrice: 6500,
      currency: "THB",
      vatApplicable: true,
      isActive: true,
    },
    {
      id: "4h-14ft",
      durationId: "4h",
      boatModel: "Aquathrill 14 FT",
      boatLengthFt: 14,
      minPax: 1,
      maxPassengers: 4,
      maxWeightKg: 400,
      sellingPrice: 10900,
      discountedPrice: null,
      netPrice: 7500,
      currency: "THB",
      vatApplicable: true,
      isActive: true,
    },
    {
      id: "4h-17ft",
      durationId: "4h",
      boatModel: "Aquathrill 17 FT",
      boatLengthFt: 17,
      minPax: 1,
      maxPassengers: 6,
      maxWeightKg: 500,
      sellingPrice: 11900,
      discountedPrice: null,
      netPrice: 8500,
      currency: "THB",
      vatApplicable: true,
      isActive: true,
    },
  ],
  transferRules: [
    {
      id: "complimentary",
      label: "Complimentary Round-Trip Transfer",
      chargeType: "COMPLIMENTARY",
      amount: 0,
      areas: [
        "Patong",
        "Tri Trang",
        "Kata",
        "Karon",
        "Kedu",
        "Kalim",
        "Phuket Town",
        "Koh Sirey",
        "Laem Hin",
        "Koh Kaew",
        "Sapam",
      ],
      applicableDurationIds: ["4h"],
    },
    {
      id: "per-person-250",
      label: "Additional Per-Person Surcharge",
      chargeType: "PER_PERSON",
      amount: 250,
      areas: [
        "Kamala",
        "Nakalay",
        "Surin",
        "Bang Tao",
        "Laguna",
        "Panwa",
        "Ao Yon",
        "Rawai",
        "Nai Harn",
        "Saiyuan",
        "Chalong",
      ],
      applicableDurationIds: ["4h"],
    },
    {
      id: "per-vehicle-2000",
      label: "Private Vehicle Surcharge",
      chargeType: "PER_VEHICLE",
      amount: 2000,
      areas: ["Nai Yang", "Airport", "Nai Thon", "Layan", "Ao Por", "Mai Khao"],
      applicableDurationIds: ["4h"],
    },
  ],
  includedServices: [
    "Round-trip transfers",
    "Snorkeling equipment",
    "Meals",
    "Non-alcoholic beverages",
    "Boat captain",
    "Insurance",
  ],
  policies: {
    reschedulingBefore5pm: "No charge when notified before 5:00 PM",
    reschedulingAfter5pmFeePerBoat: 1000,
    cancellationBefore5pm: "No charge when notified before 5:00 PM",
    cancellationAfter5pmNetPercent: 50,
    noShowNetPercent: 100,
    illnessPolicy: "Government or certified private hospital medical certificate required",
    paymentPolicy: "Operator receives full Net Price before customer travel",
    weatherDisclaimer: "Itinerary is subject to tides and weather conditions.",
  },
};

export interface AquaThrillBoatsSectionProps {
  config?: AquaThrillConfig;
  onChange: (next: AquaThrillConfig) => void;
}

export function AquaThrillBoatsSection({ config, onChange }: AquaThrillBoatsSectionProps) {
  const current = config ?? DEFAULT_AQUATHRILL_CONFIG;
  const durations = current.durations?.length ? current.durations : DEFAULT_AQUATHRILL_CONFIG.durations;
  const boats = current.boats?.length ? current.boats : DEFAULT_AQUATHRILL_CONFIG.boats;

  const updateDuration = (index: number, patch: Partial<AquaThrillDurationOption>) => {
    const next = durations.map((d, idx) => (idx === index ? { ...d, ...patch } : d));
    onChange({ ...current, durations: next, boats });
  };

  const addDuration = () => {
    const newId = `dur-${Date.now()}`;
    onChange({
      ...current,
      durations: [
        ...durations,
        {
          id: newId,
          label: "New Duration Option",
          durationMinutes: 60,
          transferMode: "SELF_TRANSFER",
          isActive: true,
        },
      ],
      boats,
    });
  };

  const removeDuration = (id: string) => {
    if (durations.length <= 1) return;
    onChange({
      ...current,
      durations: durations.filter((d) => d.id !== id),
      boats: boats.filter((b) => b.durationId !== id),
    });
  };

  const updateBoat = (index: number, patch: Partial<AquaThrillBoatOption>) => {
    const next = boats.map((b, idx) => (idx === index ? { ...b, ...patch } : b));
    onChange({ ...current, durations, boats: next });
  };

  const addBoat = (durationId?: string) => {
    const targetDurationId = durationId || durations[0]?.id || "4h";
    onChange({
      ...current,
      durations,
      boats: [
        ...boats,
        {
          id: `boat-${Date.now()}`,
          durationId: targetDurationId,
          boatModel: "Aquathrill 12 FT",
          boatLengthFt: 12,
          minPax: 1,
          maxPassengers: 2,
          maxWeightKg: 200,
          sellingPrice: 0,
          discountedPrice: null,
          netPrice: null,
          currency: current.currency || "THB",
          vatApplicable: true,
          isActive: true,
        },
      ],
    });
  };

  const removeBoat = (id: string) => {
    if (boats.length <= 1) return;
    onChange({
      ...current,
      durations,
      boats: boats.filter((b) => b.id !== id),
    });
  };

  return (
    <section
      data-testid="aquathrill-boats-section"
      className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[#18282A] flex items-center gap-2">
            <Anchor className="h-4 w-4 text-[#176779]" />
            Boat &amp; Duration Options
          </h2>
          <p className="mt-0.5 text-xs text-[#74818A]">
            Configure AquaThrill duration options and associate compatible boat models, passenger
            capacities, and weight limits with each duration.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addDuration}
            className="gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Duration
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => addBoat()}
            className="gap-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Boat Option
          </Button>
        </div>
      </div>

      {/* Durations */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
          Duration Options
        </h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {durations.map((dur, idx) => (
            <div
              key={dur.id}
              className="rounded-xl border border-[#E5EAED] bg-[#FAFCFD] p-4 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#18282A]">Duration Label</label>
                  {durations.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeDuration(dur.id)}
                      className="text-red-500 hover:text-red-700 transition-colors"
                      title="Remove duration"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
                <Input
                  className="w-full text-xs"
                  value={dur.label}
                  onChange={(e) => updateDuration(idx, { label: e.target.value })}
                  placeholder="e.g., 4 Hours (Adventure / Half Day Trip)"
                />
                <div className="grid grid-cols-1 gap-2 xs:grid-cols-2">
                  <div className="min-w-0">
                    <label className="text-[11px] text-[#475569] block mb-1">Minutes</label>
                    <Input
                      type="number"
                      min={15}
                      className="w-full text-xs"
                      value={dur.durationMinutes}
                      onChange={(e) =>
                        updateDuration(idx, {
                          durationMinutes: Math.max(15, Number(e.target.value) || 60),
                        })
                      }
                    />
                  </div>
                  <div className="min-w-0">
                    <label className="text-[11px] text-[#475569] block mb-1">Transfer Mode</label>
                    <CustomSelect<"SELF_TRANSFER" | "HOTEL_TRANSFER">
                      id={`aquathrill-transfer-mode-${dur.id}`}
                      data-testid={`aquathrill-transfer-mode-${dur.id}`}
                      aria-label="Transfer Mode"
                      size="sm"
                      value={dur.transferMode}
                      onChange={(val) => updateDuration(idx, { transferMode: val })}
                      options={[
                        { value: "SELF_TRANSFER", label: "Self-transfer to pier" },
                        { value: "HOTEL_TRANSFER", label: "Hotel transfers available" },
                      ]}
                      className="w-full"
                      triggerClassName="h-9 w-full text-xs truncate"
                    />
                  </div>
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#475569] pt-2 border-t border-[#EEF2F3]">
                <input
                  type="checkbox"
                  checked={dur.isActive}
                  onChange={(e) => updateDuration(idx, { isActive: e.target.checked })}
                />
                Active duration
              </label>
            </div>
          ))}
        </div>
      </div>

      {/* Compatible Boat Options */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
          Compatible Boat Models
        </h3>
        <div className="space-y-3">
          {boats.map((boat, idx) => (
            <div
              key={boat.id}
              className="rounded-xl border border-[#E5EAED] bg-white p-4 space-y-3 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-2">
                <span className="text-xs font-bold text-[#176779]">
                  {boat.boatModel || "Boat Option"} — {boat.boatLengthFt} FT
                </span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 text-xs text-[#475569]">
                    <input
                      type="checkbox"
                      checked={boat.isActive}
                      onChange={(e) => updateBoat(idx, { isActive: e.target.checked })}
                    />
                    Active
                  </label>
                  {boats.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeBoat(boat.id)}
                      className="text-red-500 hover:text-red-700 transition-colors"
                      title="Remove boat option"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
                <div className="min-w-0">
                  <label className="text-[11px] font-medium text-[#475569] block mb-1">Compatible Duration</label>
                  <CustomSelect<string>
                    id={`aquathrill-boat-duration-${boat.id}`}
                    data-testid={`aquathrill-boat-duration-${boat.id}`}
                    aria-label="Duration"
                    size="sm"
                    searchable
                    value={boat.durationId}
                    onChange={(val) => updateBoat(idx, { durationId: val })}
                    options={durations.map((d) => ({ value: d.id, label: d.label }))}
                    className="w-full"
                    triggerClassName="h-9 w-full text-xs truncate"
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[11px] font-medium text-[#475569] block mb-1">Boat Model</label>
                  <Input
                    className="w-full text-xs"
                    value={boat.boatModel}
                    onChange={(e) => updateBoat(idx, { boatModel: e.target.value })}
                    placeholder="e.g., Aquathrill 12 FT"
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[11px] font-medium text-[#475569] block mb-1">Boat Length (FT)</label>
                  <Input
                    type="number"
                    min={1}
                    className="w-full text-xs"
                    value={boat.boatLengthFt}
                    onChange={(e) =>
                      updateBoat(idx, { boatLengthFt: Math.max(1, Number(e.target.value) || 12) })
                    }
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[11px] font-medium text-[#475569] block mb-1">Passenger Capacity</label>
                  <Input
                    type="number"
                    min={1}
                    className="w-full text-xs"
                    value={boat.maxPassengers}
                    onChange={(e) =>
                      updateBoat(idx, { maxPassengers: Math.max(1, Number(e.target.value) || 2) })
                    }
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[11px] font-medium text-[#475569] block mb-1">Maximum Weight (KG)</label>
                  <Input
                    type="number"
                    min={50}
                    className="w-full text-xs"
                    value={boat.maxWeightKg}
                    onChange={(e) =>
                      updateBoat(idx, { maxWeightKg: Math.max(0, Number(e.target.value) || 200) })
                    }
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Operational & Cancellation Policies */}
      <div className="rounded-xl border border-[#E5EAED] bg-[#FAFCFD] p-4 space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
          Operational &amp; Weather Policy
        </h3>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="text-[11px] text-[#475569]">Weather / Tide Disclaimer</label>
            <Input
              value={current.policies?.weatherDisclaimer ?? ""}
              onChange={(e) =>
                onChange({
                  ...current,
                  durations,
                  boats,
                  policies: {
                    ...(current.policies ?? {}),
                    weatherDisclaimer: e.target.value,
                  },
                })
              }
              placeholder="Itinerary is subject to tides and weather conditions."
            />
          </div>
          <div>
            <label className="text-[11px] text-[#475569]">
              Rescheduling Fee After 5:00 PM (THB / Boat)
            </label>
            <Input
              type="number"
              min={0}
              value={current.policies?.reschedulingAfter5pmFeePerBoat ?? 1000}
              onChange={(e) =>
                onChange({
                  ...current,
                  durations,
                  boats,
                  policies: {
                    ...(current.policies ?? {}),
                    reschedulingAfter5pmFeePerBoat: Math.max(0, Number(e.target.value) || 0),
                  },
                })
              }
            />
          </div>
        </div>
      </div>
    </section>
  );
}
