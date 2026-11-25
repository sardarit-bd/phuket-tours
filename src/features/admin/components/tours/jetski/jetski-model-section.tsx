"use client";

import * as React from "react";
import { Plus, Trash2, Waves, Gauge, Users, Clock, DollarSign, Weight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { CustomSelect } from "@/components/ui/custom-select";

export interface JetskiModelItem {
  id: string;
  name: string;
  model: string;
  engineSpecs: string;
  seats: number; // 1 or 2
  maxCapacity: number; // 1 or 2 riders
  weightLimitKg?: number;
  durationMinutes: number;
  sellingPrice: number;
  netPrice: number;
  description: string;
  isActive: boolean;
}

export interface JetskiModelSectionProps {
  jetskis: JetskiModelItem[];
  onChange: (jetskis: JetskiModelItem[]) => void;
  currency: string;
}

const PRESET_MODELS = [
  {
    name: "Yamaha 1100 Single/Double Cruiser",
    model: "Yamaha VX 1100",
    engineSpecs: "1,049cc 3-cylinder TR-1 High Output",
    seats: 2,
    maxCapacity: 2,
    weightLimitKg: 180,
    durationMinutes: 180,
    sellingPrice: 5900,
    netPrice: 4800,
    description: "Agile, nimble and fuel-efficient. Perfect for solo riders or lightweight couples.",
  },
  {
    name: "Sea-Doo 1630 High Performance Safari",
    model: "Sea-Doo GTX 1630",
    engineSpecs: "1,630cc Rotax ACE 170HP Engine",
    seats: 2,
    maxCapacity: 2,
    weightLimitKg: 220,
    durationMinutes: 180,
    sellingPrice: 6900,
    netPrice: 5600,
    description: "Premium stability with spacious touring seat, deep V-hull and high cruising speed.",
  },
  {
    name: "Yamaha 1800 Supercharged Power Ski",
    model: "Yamaha FX SVHO 1800",
    engineSpecs: "1,812cc Super Vortex High Output Supercharged",
    seats: 2,
    maxCapacity: 2,
    weightLimitKg: 240,
    durationMinutes: 240,
    sellingPrice: 8900,
    netPrice: 7200,
    description: "Maximum acceleration and luxury comfort for long-range coastal exploration.",
  },
];

export function JetskiModelSection({
  jetskis,
  onChange,
  currency,
}: JetskiModelSectionProps) {
  const handleAddModel = (presetIndex?: number) => {
    const preset = presetIndex !== undefined ? PRESET_MODELS[presetIndex] : null;
    const newId = `jetski-${Date.now()}`;
    const newItem: JetskiModelItem = preset
      ? {
          id: newId,
          ...preset,
          isActive: true,
        }
      : {
          id: newId,
          name: "New Jet Ski Option",
          model: "Yamaha / Sea-Doo Model",
          engineSpecs: "1,100cc 4-stroke",
          seats: 2,
          maxCapacity: 2,
          weightLimitKg: 200,
          durationMinutes: 180,
          sellingPrice: 5900,
          netPrice: 4800,
          description: "Comfortable cruising jet ski with safety gear included.",
          isActive: true,
        };

    onChange([...jetskis, newItem]);
  };

  const handleUpdate = (id: string, updates: Partial<JetskiModelItem>) => {
    onChange(jetskis.map((j) => (j.id === id ? { ...j, ...updates } : j)));
  };

  const handleRemove = (id: string) => {
    onChange(jetskis.filter((j) => j.id !== id));
  };

  return (
    <div className="space-y-6" data-testid="jetski-model-section">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <span className="text-xs text-[#74818A] block">
            Add or configure bookable Jet Ski models. Price is per jet ski (vehicle-based rate).
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handleAddModel()}
            className="text-xs h-8 text-[#176779] border-[#176779]/30 hover:bg-[#E8F8F5]"
            data-testid="add-jetski-model-btn"
          >
            <Plus className="h-3 w-3 mr-1" /> Add Custom Model
          </Button>
        </div>
      </div>

      {/* Quick Presets Banner */}
      <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-3.5">
        <span className="text-[11px] font-bold text-sky-900 block mb-2">
          Quick-Add Common Models &amp; Specs:
        </span>
        <div className="flex flex-wrap gap-2">
          {PRESET_MODELS.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleAddModel(idx)}
              className="text-xs bg-white border border-sky-200 hover:border-sky-400 text-sky-800 px-2.5 py-1.5 rounded-lg shadow-2xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-3 w-3 text-sky-600" />
              <span>{preset.model} ({preset.sellingPrice.toLocaleString()} {currency})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Models List */}
      <div className="space-y-4">
        {jetskis.map((item, index) => (
          <div
            key={item.id}
            className={`rounded-2xl border p-5 transition-all shadow-2xs ${
              item.isActive ? "border-[#E5EAED] bg-[#F8FAFB]" : "border-slate-200 bg-slate-50 opacity-75"
            }`}
            data-testid={`jetski-model-card-${item.id}`}
          >
            <div className="flex items-center justify-between border-b border-[#EEF2F3] pb-3 mb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#176779] text-[11px] font-bold text-white">
                  {index + 1}
                </span>
                <span className="font-outfit text-sm font-bold text-[#18282A]">
                  {item.name || `Jet Ski Model #${index + 1}`}
                </span>
              </div>
              <div className="flex items-center gap-4">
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
                  data-testid={`remove-jetski-${item.id}`}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Remove
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Package Option Name *
                </label>
                <Input
                  value={item.name}
                  onChange={(e) => handleUpdate(item.id, { name: e.target.value })}
                  placeholder="e.g. Yamaha 1100 Twin Rider Safari"
                  className="h-9 text-xs bg-white"
                  data-testid={`jetski-name-${item.id}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Jet Ski Model Code / Series *
                </label>
                <Input
                  value={item.model}
                  onChange={(e) => handleUpdate(item.id, { model: e.target.value })}
                  placeholder="e.g. Yamaha VX 1100 / Sea-Doo 1630"
                  className="h-9 text-xs bg-white"
                  data-testid={`jetski-model-${item.id}`}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Engine Specifications
                </label>
                <Input
                  value={item.engineSpecs}
                  onChange={(e) => handleUpdate(item.id, { engineSpecs: e.target.value })}
                  placeholder="e.g. 1,049cc 3-cylinder TR-1 High Output 4-stroke"
                  className="h-9 text-xs bg-white"
                  data-testid={`jetski-engine-${item.id}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Duration (Minutes) *
                </label>
                <Input
                  type="number"
                  min={30}
                  step={15}
                  value={item.durationMinutes}
                  onChange={(e) => handleUpdate(item.id, { durationMinutes: Number(e.target.value) })}
                  className="h-9 text-xs bg-white"
                  data-testid={`jetski-duration-${item.id}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Rider Capacity (Max Riders per Ski) *
                </label>
                <CustomSelect<number>
                  value={item.maxCapacity}
                  onChange={(val) => handleUpdate(item.id, { maxCapacity: val, seats: val })}
                  options={[
                    { value: 1, label: "1 Rider (Solo driver only)" },
                    { value: 2, label: "2 Riders (1 Driver + 1 Passenger)" },
                  ]}
                  data-testid={`jetski-capacity-${item.id}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Combined Weight Limit (KG)
                </label>
                <Input
                  type="number"
                  min={80}
                  max={300}
                  value={item.weightLimitKg || ""}
                  onChange={(e) => handleUpdate(item.id, { weightLimitKg: e.target.value ? Number(e.target.value) : undefined })}
                  placeholder="e.g. 200 kg"
                  className="h-9 text-xs bg-white"
                  data-testid={`jetski-weight-${item.id}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Selling Price ({currency}) *
                </label>
                <Input
                  type="number"
                  min={0}
                  value={item.sellingPrice}
                  onChange={(e) => handleUpdate(item.id, { sellingPrice: Number(e.target.value) })}
                  className="h-9 text-xs bg-white font-bold text-[#176779]"
                  data-testid={`jetski-price-${item.id}`}
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#74818A] block mb-1">
                  Net Cost ({currency}) <span className="text-[10px] text-amber-600">(Admin Internal)</span>
                </label>
                <Input
                  type="number"
                  min={0}
                  value={item.netPrice}
                  onChange={(e) => handleUpdate(item.id, { netPrice: Number(e.target.value) })}
                  className="h-9 text-xs bg-white"
                  data-testid={`jetski-net-price-${item.id}`}
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="text-[11px] font-semibold text-[#18282A] block mb-1">
                  Model Description / Rider Notes
                </label>
                <Input
                  value={item.description}
                  onChange={(e) => handleUpdate(item.id, { description: e.target.value })}
                  placeholder="e.g. Stable high-speed hull with waterproof storage and safety kill switch."
                  className="h-9 text-xs bg-white"
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
