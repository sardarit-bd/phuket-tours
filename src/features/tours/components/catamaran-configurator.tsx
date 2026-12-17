"use client";

import * as React from "react";
import { Anchor, AlertTriangle, Calendar, Users, Utensils, Sparkles, MapPin, Clock } from "lucide-react";
import type { CatamaranConfig } from "@/features/admin/types/product-builder";
import {
  computeCatamaranLivePricing,
  type CatamaranLivePricingBreakdown,
} from "../utils/catamaran-pricing";

export interface CatamaranSelectionState {
  programId: string;
  destinationId: string | null;
  departureSchedule: string | null;
  travelDate: string;
  guests: number;
  foodMenuOptionIds: string[];
  optionalServiceSelections: Array<{ id: string; quantity: number }>;
}

interface CatamaranConfiguratorProps {
  config: CatamaranConfig;
  value: CatamaranSelectionState;
  onChange: (next: CatamaranSelectionState) => void;
  currency?: string;
  taxRate?: number;
  showDetailsLists?: boolean;
  onPricingChange?: (breakdown: CatamaranLivePricingBreakdown | null) => void;
}

export function buildDefaultCatamaranSelection(config: CatamaranConfig): CatamaranSelectionState {
  const firstProg = (config.programs ?? []).find((p) => p.isActive !== false) ?? config.programs?.[0];
  const activeDests = (config.destinations ?? []).filter((d) => d.isActive !== false);
  const compatDest = firstProg?.destinationIds?.length
    ? activeDests.find((d) => firstProg.destinationIds?.includes(d.id))
    : activeDests[0];

  return {
    programId: firstProg?.id ?? "",
    destinationId: compatDest?.id ?? null,
    departureSchedule: firstProg?.departureSchedules?.[0] ?? null,
    travelDate: new Date().toISOString().slice(0, 10),
    guests: Math.min(firstProg?.includedGuests ?? 2, firstProg?.maxGuests ?? 10),
    foodMenuOptionIds: (config.foodMenuOptions ?? [])
      .filter((f) => f.isActive !== false && f.pricingMode === "INCLUDED")
      .map((f) => f.id),
    optionalServiceSelections: [],
  };
}

export function CatamaranConfigurator({
  config,
  value,
  onChange,
  currency = "THB",
  taxRate = 0,
  showDetailsLists = false,
  onPricingChange,
}: CatamaranConfiguratorProps) {
  const activePrograms = React.useMemo(
    () => (config.programs ?? []).filter((p) => p.isActive !== false),
    [config.programs]
  );

  const selectedProgram = React.useMemo(
    () => activePrograms.find((p) => p.id === value.programId) ?? activePrograms[0] ?? null,
    [activePrograms, value.programId]
  );

  const compatibleDestinations = React.useMemo(() => {
    const active = (config.destinations ?? []).filter((d) => d.isActive !== false);
    if (!selectedProgram?.destinationIds?.length) return active;
    return active.filter((d) => selectedProgram.destinationIds?.includes(d.id));
  }, [config.destinations, selectedProgram]);

  const schedules = selectedProgram?.departureSchedules ?? [];
  const activeFoods = (config.foodMenuOptions ?? []).filter((f) => f.isActive !== false);
  const activeServices = (config.optionalServices ?? []).filter((s) => s.isActive !== false);

  const breakdown = React.useMemo(
    () =>
      computeCatamaranLivePricing(config, {
        programId: selectedProgram?.id,
        destinationId: value.destinationId,
        travelDate: value.travelDate,
        guests: value.guests,
        foodMenuOptionIds: value.foodMenuOptionIds,
        optionalServiceSelections: value.optionalServiceSelections,
        taxRate,
      }),
    [config, selectedProgram?.id, value, taxRate]
  );

  React.useEffect(() => {
    onPricingChange?.(breakdown);
  }, [breakdown, onPricingChange]);

  const fmt = (n: number) => `${currency} ${Number(n || 0).toLocaleString()}`;

  const toggleFood = (id: string) => {
    const exists = value.foodMenuOptionIds.includes(id);
    if (exists) {
      onChange({ ...value, foodMenuOptionIds: value.foodMenuOptionIds.filter((f) => f !== id) });
      return;
    }
    const next = config.oneFoodSetPerTrip ? [id] : [...value.foodMenuOptionIds, id];
    onChange({ ...value, foodMenuOptionIds: next });
  };

  const toggleService = (id: string) => {
    const exists = value.optionalServiceSelections.some((s) => s.id === id);
    const next = exists
      ? value.optionalServiceSelections.filter((s) => s.id !== id)
      : [...value.optionalServiceSelections, { id, quantity: 1 }];
    onChange({ ...value, optionalServiceSelections: next });
  };

  const updateServiceQty = (id: string, qty: number) => {
    const next = value.optionalServiceSelections.map((s) =>
      s.id === id ? { ...s, quantity: Math.max(1, qty) } : s
    );
    onChange({ ...value, optionalServiceSelections: next });
  };

  return (
    <div className="space-y-4" data-testid="catamaran-configurator">
      {/* Program & Duration Selector */}
      <div className="space-y-1.5">
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <Anchor className="h-3.5 w-3.5 text-cyan-700" />
          Program &amp; Duration
        </label>
        <div className="grid grid-cols-1 gap-2">
          {activePrograms.map((prog) => {
            const isSelected = prog.id === selectedProgram?.id;
            return (
              <button
                key={prog.id}
                type="button"
                onClick={() =>
                  onChange({
                    ...value,
                    programId: prog.id,
                    departureSchedule: prog.departureSchedules?.[0] ?? null,
                    guests: Math.min(value.guests, prog.maxGuests),
                  })
                }
                className={`w-full rounded-xl border p-3 text-left transition ${
                  isSelected
                    ? "border-cyan-600 bg-cyan-50/60 ring-1 ring-cyan-600"
                    : "border-slate-200 bg-white hover:border-cyan-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900">{prog.name}</span>
                  <span className="text-xs font-medium text-cyan-800">{prog.durationLabel}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">
                  Up to {prog.includedGuests} guests included · Max {prog.maxGuests} guests
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tour Date & Seasonal Pricing Status */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Calendar className="h-3.5 w-3.5 text-cyan-700" />
            Tour Date
          </label>
          <input
            type="date"
            value={value.travelDate}
            onChange={(e) => onChange({ ...value, travelDate: e.target.value })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Users className="h-3.5 w-3.5 text-cyan-700" />
            Guests (Max {selectedProgram?.maxGuests ?? 1})
          </label>
          <input
            type="number"
            min={1}
            max={selectedProgram?.maxGuests ?? 50}
            value={value.guests}
            onChange={(e) =>
              onChange({
                ...value,
                guests: Math.max(1, Number(e.target.value) || 1),
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      {breakdown && !breakdown.isAvailable && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Selected date is unavailable ({breakdown.seasonPeriodName || "seasonal closure"}).
          </span>
        </div>
      )}

      {breakdown?.exceedsMaxGuests && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            Guest count exceeds maximum capacity ({breakdown.maxGuests}) for {breakdown.programName}.
          </span>
        </div>
      )}

      {/* Destination Selector */}
      {compatibleDestinations.length > 0 && (
        <div className="space-y-1">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <MapPin className="h-3.5 w-3.5 text-cyan-700" />
            Destination
          </label>
          <select
            value={value.destinationId ?? ""}
            onChange={(e) => onChange({ ...value, destinationId: e.target.value || null })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {compatibleDestinations.map((dest) => (
              <option key={dest.id} value={dest.id}>
                {dest.name}
                {dest.additionalPrice ? ` (+${fmt(dest.additionalPrice)})` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Departure Schedule Selector */}
      {schedules.length > 0 && (
        <div className="space-y-1">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Clock className="h-3.5 w-3.5 text-cyan-700" />
            Departure Schedule
          </label>
          <select
            value={value.departureSchedule ?? ""}
            onChange={(e) => onChange({ ...value, departureSchedule: e.target.value || null })}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            {schedules.map((sch) => (
              <option key={sch} value={sch}>
                {sch}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Food Menu Options */}
      {activeFoods.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Utensils className="h-3.5 w-3.5 text-cyan-700" />
            Food Menu Options
          </div>
          <div className="space-y-1.5">
            {activeFoods.map((food) => {
              const checked = value.foodMenuOptionIds.includes(food.id);
              return (
                <label
                  key={food.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFood(food.id)}
                    />
                    <span className="font-medium text-slate-800">{food.name}</span>
                  </span>
                  <span className="text-slate-600">
                    {food.pricingMode === "INCLUDED"
                      ? "Included"
                      : `${fmt(food.price)} / ${food.pricingMode === "PER_GUEST" ? "guest" : "booking"}`}
                  </span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Optional Onboard Services */}
      {activeServices.length > 0 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-cyan-700" />
            Optional Onboard Services
          </div>
          <div className="space-y-1.5">
            {activeServices.map((svc) => {
              const sel = value.optionalServiceSelections.find((s) => s.id === svc.id);
              return (
                <div
                  key={svc.id}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(sel)}
                      onChange={() => toggleService(svc.id)}
                    />
                    <span className="font-medium text-slate-800">{svc.name}</span>
                  </label>
                  <div className="flex items-center gap-2">
                    {sel && svc.pricingMode === "PER_HOUR" && (
                      <input
                        type="number"
                        min={1}
                        max={24}
                        value={sel.quantity}
                        onChange={(e) => updateServiceQty(svc.id, Number(e.target.value) || 1)}
                        className="w-14 rounded border border-slate-300 px-1.5 py-0.5 text-xs"
                        aria-label={`${svc.name} hours`}
                      />
                    )}
                    <span className="text-slate-600">
                      {fmt(svc.price)} /{" "}
                      {svc.pricingMode === "PER_GUEST"
                        ? "guest"
                        : svc.pricingMode === "PER_HOUR"
                          ? "hr"
                          : "booking"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Pricing Breakdown */}
      {breakdown && (
        <div
          className="rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5 space-y-1.5 text-xs"
          data-testid="catamaran-live-pricing"
        >
          <div className="flex items-center justify-between font-semibold text-cyan-900">
            <span>Live Pricing Breakdown</span>
            <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[11px]">
              {breakdown.seasonType === "PEAK" ? "Peak Season" : "Standard Season"}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">
              {breakdown.programName} (up to {breakdown.includedGuests} guests)
            </span>
            <span className="font-medium">{fmt(breakdown.appliedBasePrice)}</span>
          </div>
          {breakdown.extraGuests > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">
                Extra Guests ({breakdown.extraGuests} × {fmt(breakdown.additionalGuestUnitPrice)})
              </span>
              <span className="font-medium">{fmt(breakdown.additionalGuestTotal)}</span>
            </div>
          )}
          {breakdown.destinationSurcharge > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">Destination ({breakdown.destinationName})</span>
              <span className="font-medium">{fmt(breakdown.destinationSurcharge)}</span>
            </div>
          )}
          {breakdown.foodTotal > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">Food Menu Options</span>
              <span className="font-medium">{fmt(breakdown.foodTotal)}</span>
            </div>
          )}
          {breakdown.optionalServicesTotal > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">Optional Onboard Services</span>
              <span className="font-medium">{fmt(breakdown.optionalServicesTotal)}</span>
            </div>
          )}
          {breakdown.taxAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-slate-600">VAT ({taxRate}%)</span>
              <span className="font-medium">{fmt(breakdown.taxAmount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-cyan-200 pt-1.5 text-sm font-bold text-slate-900">
            <span>Estimated Total</span>
            <span>{fmt(breakdown.total)}</span>
          </div>
        </div>
      )}

      {/* Optional Facilities / Inclusions / Exclusions / Terms */}
      {showDetailsLists && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2">
          {config.facilities && config.facilities.length > 0 && (
            <div className="rounded-lg border p-3">
              <div className="font-semibold text-slate-800 mb-1">Onboard Facilities</div>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                {config.facilities.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          {config.inclusions && config.inclusions.length > 0 && (
            <div className="rounded-lg border p-3">
              <div className="font-semibold text-slate-800 mb-1">Inclusions</div>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                {config.inclusions.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          {config.exclusions && config.exclusions.length > 0 && (
            <div className="rounded-lg border p-3">
              <div className="font-semibold text-slate-800 mb-1">Exclusions</div>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                {config.exclusions.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
          {config.termsAndConditions && config.termsAndConditions.length > 0 && (
            <div className="rounded-lg border p-3">
              <div className="font-semibold text-slate-800 mb-1">Terms &amp; Conditions</div>
              <ul className="list-disc pl-4 space-y-0.5 text-slate-600">
                {config.termsAndConditions.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
