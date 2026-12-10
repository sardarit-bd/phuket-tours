"use client";

import * as React from "react";
import type { AtvDurationOptionItem, BookingPackageOption, BuggyEditorState } from "../types";

export interface BuggyBookingEditorProps {
  state: BuggyEditorState;
  packages: BookingPackageOption[];
  durationOptions?: AtvDurationOptionItem[];
  currency: string;
  onChange: (patch: Partial<Omit<BuggyEditorState, "type">>) => void;
}

export function BuggyBookingEditor({
  state,
  packages,
  currency,
  onChange,
}: BuggyBookingEditorProps) {
  const selectedPkg = packages.find((p) => p.id === state.packageId) ?? packages[0];
  const maxPerBuggy = Math.max(1, Number(selectedPkg?.maxCapacity ?? 2));
  return (
    <div data-testid="buggy-booking-editor" className="space-y-3 border-t border-[#E5EAED] pt-4">
      <div className="text-xs font-bold text-[#18282A] uppercase tracking-wider">
        Buggy Option &amp; Configuration
      </div>
      {packages.length > 0 && (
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
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Buggy Quantity</span>
          <input
            type="number"
            min={1}
            max={20}
            data-testid="buggy-editor-quantity"
            value={state.buggyQuantity}
            onChange={(e) => onChange({ buggyQuantity: Math.max(1, Number(e.target.value) || 1) })}
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Buggy Riders</span>
          <input
            type="number"
            min={0}
            max={state.buggyQuantity * maxPerBuggy}
            data-testid="buggy-editor-riders"
            value={state.riderQuantity}
            onChange={(e) => onChange({ riderQuantity: Math.max(0, Number(e.target.value) || 0) })}
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Adult Passengers</span>
          <input
            type="number"
            min={0}
            data-testid="buggy-editor-adult-passengers"
            value={state.adultPassengerQuantity}
            onChange={(e) =>
              onChange({ adultPassengerQuantity: Math.max(0, Number(e.target.value) || 0) })
            }
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Child Passengers</span>
          <input
            type="number"
            min={0}
            data-testid="buggy-editor-child-passengers"
            value={state.childPassengerQuantity}
            onChange={(e) =>
              onChange({ childPassengerQuantity: Math.max(0, Number(e.target.value) || 0) })
            }
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
      </div>
    </div>
  );
}
