"use client";

import * as React from "react";
import { useIsAdminRole } from "@/features/auth/hooks/use-is-admin";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CustomSelect } from "@/components/ui/custom-select";
import { DurationPickerField } from "@/features/tours/components/duration-picker-field";
import type { VehiclePricingMode } from "@/features/tours/utils/vehicle-tour";

export interface VehicleModelItem {
  id: string;
  name: string;
  model: string;
  engineSpecs: string;
  maxCapacity: number;
  minVehicles: number;
  maxVehicles: number;
  durationMinutes: number;
  sellingPrice: number;
  netPrice: number;
  netPriceChild?: number | null;
  pricingMode: VehiclePricingMode;
  riderPrice: number;
  passengerPrice: number;
  childPrice: number;
  childAgeRange: string;
  description: string;
  isActive: boolean;
}

export interface VehicleModelSectionProps {
  editorType: "ATV" | "BUGGY";
  models: VehicleModelItem[];
  onChange: (models: VehicleModelItem[]) => void;
  currency: string;
}

const PRICING_MODE_OPTIONS: Array<{ value: VehiclePricingMode; label: string }> = [
  { value: "PER_VEHICLE", label: "Per Vehicle (Flat Rate × Qty)" },
  { value: "RIDER_PASSENGER_CHILD", label: "Rider / Passenger / Child Split" },
  { value: "ADULT_CHILD", label: "Adult & Child Pricing" },
  { value: "PER_RIDER", label: "Per Rider" },
  { value: "PER_PASSENGER", label: "Per Passenger" },
];

export function VehicleModelSection({
  editorType,
  models,
  onChange,
  currency,
}: VehicleModelSectionProps) {
  const isAdmin = useIsAdminRole();
  const unitLabel = editorType === "ATV" ? "ATV" : "Buggy";

  const handleAddModel = () => {
    const newItem: VehicleModelItem = {
      id: `${editorType.toLowerCase()}-${Date.now()}`,
      name: editorType === "ATV" ? "ATV 1 Hour Tour" : "Buggy 60 Minutes (600cc)",
      model: editorType === "ATV" ? "200cc Automatic ATV" : "600cc Off-Road Buggy",
      engineSpecs: editorType === "ATV" ? "200cc Automatic" : "600cc 4-Stroke",
      maxCapacity: 2,
      minVehicles: 1,
      maxVehicles: 10,
      durationMinutes: 60,
      sellingPrice: editorType === "ATV" ? 1800 : 1900,
      netPrice: editorType === "ATV" ? 1200 : 1400,
      netPriceChild: null,
      pricingMode: editorType === "ATV" ? "RIDER_PASSENGER_CHILD" : "PER_VEHICLE",
      riderPrice: editorType === "ATV" ? 1800 : 1900,
      passengerPrice: editorType === "ATV" ? 1300 : 0,
      childPrice: editorType === "ATV" ? 1300 : 1900,
      childAgeRange: "4-11",
      description: "",
      isActive: true,
    };
    onChange([...models, newItem]);
  };

  const handleUpdate = (id: string, updates: Partial<VehicleModelItem>) => {
    onChange(models.map((m) => (m.id === id ? { ...m, ...updates } : m)));
  };

  const handleRemove = (id: string) => {
    onChange(models.filter((m) => m.id !== id));
  };

  return (
    <div className="space-y-5" data-testid={`${editorType.toLowerCase()}-model-section`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-xs text-[#74818A]">
          Configure {unitLabel} models, capacity, vehicle quantity limits, and pricing mode. All pricing rules are Admin-controlled.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleAddModel}
          className="text-xs h-9 text-[#176779] border-[#176779]/30 hover:bg-[#E8F8F5] shrink-0"
          data-testid="add-vehicle-model-btn"
        >
          <Plus className="h-3.5 w-3.5 mr-1" /> Add {unitLabel} Model
        </Button>
      </div>

      <div className="space-y-4">
        {models.map((item, index) => (
          <div
            key={item.id}
            className={`rounded-2xl border p-4 sm:p-5 transition-all shadow-2xs ${
              item.isActive ? "border-[#E5EAED] bg-[#F8FAFB]" : "border-slate-200 bg-slate-50 opacity-75"
            }`}
            data-testid={`vehicle-model-card-${item.id}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F3] pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#176779] text-[11px] font-bold text-white">
                  {index + 1}
                </span>
                <span className="font-outfit text-sm font-bold text-[#18282A]">
                  {item.name || `${unitLabel} Model #${index + 1}`}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={item.isActive}
                    onCheckedChange={(checked) => handleUpdate(item.id, { isActive: checked })}
                    id={`active-${item.id}`}
                  />
                  <label htmlFor={`active-${item.id}`} className="text-xs font-semibold text-[#18282A] cursor-pointer">
                    {item.isActive ? "Active" : "Inactive"}
                  </label>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemove(item.id)}
                  className="text-xs text-rose-600 hover:bg-rose-50 h-8 px-2"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2 min-w-0">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Package Name *
                </label>
                <Input
                  value={item.name}
                  onChange={(e) => handleUpdate(item.id, { name: e.target.value })}
                  placeholder={`e.g. ${unitLabel} 1 Hour Adventure`}
                  className="w-full"
                />
              </div>
              <div className="min-w-0">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  {unitLabel} Model / Variant
                </label>
                <Input
                  value={item.model}
                  onChange={(e) => handleUpdate(item.id, { model: e.target.value })}
                  placeholder={editorType === "ATV" ? "e.g. 200cc Automatic ATV" : "e.g. 600cc Off-Road"}
                  className="w-full"
                />
              </div>

              <div className="min-w-0">
                <DurationPickerField
                  id={`vehicle-duration-${item.id}`}
                  label={`${unitLabel} Duration`}
                  description={`Rental or safari duration per ${unitLabel}.`}
                  value={item.durationMinutes}
                  allowedUnits={["Minutes", "Hours"]}
                  defaultUnit="Minutes"
                  onChange={({ minutes }) => handleUpdate(item.id, { durationMinutes: minutes })}
                />
              </div>
              <div className="min-w-0">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Max Passengers per {unitLabel}
                </label>
                <Input
                  type="number"
                  min={1}
                  max={10}
                  value={item.maxCapacity}
                  onChange={(e) => handleUpdate(item.id, { maxCapacity: Math.max(1, Number(e.target.value) || 1) })}
                  className="w-full"
                />
              </div>
              <div className="grid grid-cols-2 gap-2 min-w-0">
                <div className="min-w-0">
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                    Min Qty
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={item.minVehicles}
                    onChange={(e) => handleUpdate(item.id, { minVehicles: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full"
                  />
                </div>
                <div className="min-w-0">
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                    Max Qty
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={item.maxVehicles}
                    onChange={(e) => handleUpdate(item.id, { maxVehicles: Math.min(20, Math.max(1, Number(e.target.value) || 1)) })}
                    className="w-full"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-1 min-w-0">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Pricing Mode
                </label>
                <CustomSelect
                  value={item.pricingMode}
                  onChange={(val) => handleUpdate(item.id, { pricingMode: val as VehiclePricingMode })}
                  options={PRICING_MODE_OPTIONS}
                />
              </div>
              <div className="min-w-0">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Base / Vehicle Price ({currency}) *
                </label>
                <Input
                  type="number"
                  min={0}
                  value={item.sellingPrice}
                  onChange={(e) => handleUpdate(item.id, { sellingPrice: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-full"
                />
              </div>
              {isAdmin && (
                <div className="min-w-0">
                  <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                    Net Cost ({currency})
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={item.netPrice}
                    onChange={(e) => handleUpdate(item.id, { netPrice: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full"
                  />
                </div>
              )}

              {item.pricingMode !== "PER_VEHICLE" && (
                <>
                  <div className="min-w-0">
                    <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                      {item.pricingMode === "ADULT_CHILD" ? "Adult Price" : "Rider Price"} ({currency})
                    </label>
                    <Input
                      type="number"
                      min={0}
                      value={item.riderPrice}
                      onChange={(e) => handleUpdate(item.id, { riderPrice: Math.max(0, Number(e.target.value) || 0) })}
                      className="w-full"
                    />
                  </div>
                  {(item.pricingMode === "RIDER_PASSENGER_CHILD" || item.pricingMode === "PER_PASSENGER") && (
                    <div className="min-w-0">
                      <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                        Passenger Price ({currency})
                      </label>
                      <Input
                        type="number"
                        min={0}
                        value={item.passengerPrice}
                        onChange={(e) => handleUpdate(item.id, { passengerPrice: Math.max(0, Number(e.target.value) || 0) })}
                        className="w-full"
                      />
                    </div>
                  )}
                  {(item.pricingMode === "RIDER_PASSENGER_CHILD" || item.pricingMode === "ADULT_CHILD") && (
                    <>
                      {isAdmin && (
                        <div className="min-w-0">
                          <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                            Child Net Cost ({currency}){" "}
                            <span className="text-[10px] font-medium text-amber-600">(Admin Only)</span>
                          </label>
                          <Input
                            type="number"
                            min={0}
                            data-testid="input-vehicle-net-price-child"
                            placeholder="Optional child net cost"
                            value={item.netPriceChild ?? ""}
                            onChange={(e) =>
                              handleUpdate(item.id, {
                                netPriceChild:
                                  e.target.value === "" ? null : Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="w-full"
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                          Child Price ({currency})
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={item.childPrice}
                          onChange={(e) => handleUpdate(item.id, { childPrice: Math.max(0, Number(e.target.value) || 0) })}
                          className="w-full"
                        />
                      </div>
                      <div className="min-w-0">
                        <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                          Child Age Range
                        </label>
                        <Input
                          value={item.childAgeRange}
                          onChange={(e) => handleUpdate(item.id, { childAgeRange: e.target.value })}
                          placeholder="e.g. 4-11"
                          className="w-full"
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              <div className="sm:col-span-2 lg:col-span-3 min-w-0">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Description / Notes
                </label>
                <Input
                  value={item.description}
                  onChange={(e) => handleUpdate(item.id, { description: e.target.value })}
                  placeholder="Optional details about this vehicle package..."
                  className="w-full"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
