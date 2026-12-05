"use client";

import * as React from "react";
import { Ship } from "lucide-react";
import type { AquaThrillEditorState, BookingPackageOption } from "../types";

export interface AquaThrillBookingEditorProps {
  state: AquaThrillEditorState;
  packages: BookingPackageOption[];
  currency: string;
  onChange: (patch: Partial<Omit<AquaThrillEditorState, "type">>) => void;
}

export function AquaThrillBookingEditor({
  state,
  packages,
  currency,
  onChange,
}: AquaThrillBookingEditorProps) {
  const activePkg = packages.find((p) => p.id === state.packageId);
  const maxPax = activePkg?.maxCapacity ?? 20;

  return (
    <div data-testid="aquathrill-booking-editor" className="space-y-3 border-t border-[#E5EAED] pt-4">
      <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
        <Ship className="h-3.5 w-3.5 text-[#176779]" />
        <span>Speedboat Variant / Charter Duration</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {packages.map((pkg) => (
          <button
            key={pkg.id}
            type="button"
            onClick={() => onChange({ packageId: pkg.id })}
            className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
              state.packageId === pkg.id
                ? "border-[#176779] bg-[#F2F9FA]"
                : "border-[#E5EAED] bg-white hover:border-[#C5D1D6]"
            }`}
          >
            <div className="text-xs font-bold text-[#18282A]">{pkg.name}</div>
            <div className="text-[11px] font-semibold text-[#176779] mt-0.5">
              {currency} {Number(pkg.sellingPrice).toLocaleString()}
            </div>
          </button>
        ))}
      </div>
      <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3 text-xs">
        <span className="font-bold text-[#18282A]">Passengers (Max {maxPax})</span>
        <input
          type="number"
          min={1}
          max={maxPax}
          data-testid="aquathrill-editor-passengers"
          value={state.passengers}
          onChange={(e) => onChange({ passengers: Math.max(1, Number(e.target.value) || 1) })}
          className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
        />
      </label>
    </div>
  );
}
