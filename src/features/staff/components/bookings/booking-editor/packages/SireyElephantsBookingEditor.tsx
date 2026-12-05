"use client";

import * as React from "react";
import type { BookingPackageOption, SireyElephantsEditorState } from "../types";

export interface SireyElephantsBookingEditorProps {
  state: SireyElephantsEditorState;
  packages: BookingPackageOption[];
  currency: string;
  onChange: (patch: Partial<Omit<SireyElephantsEditorState, "type">>) => void;
}

export function SireyElephantsBookingEditor({
  state,
  packages,
  currency,
  onChange,
}: SireyElephantsBookingEditorProps) {
  return (
    <div data-testid="sirey-elephants-booking-editor" className="space-y-3 border-t border-[#E5EAED] pt-4">
      <div className="text-xs font-bold text-[#18282A] uppercase tracking-wider">
        Elephant Program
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Adults</span>
          <input
            type="number"
            min={1}
            data-testid="sirey-editor-adults"
            value={state.adults}
            onChange={(e) => onChange({ adults: Math.max(1, Number(e.target.value) || 1) })}
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Children</span>
          <input
            type="number"
            min={0}
            data-testid="sirey-editor-children"
            value={state.children}
            onChange={(e) => onChange({ children: Math.max(0, Number(e.target.value) || 0) })}
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Infants</span>
          <input
            type="number"
            min={0}
            data-testid="sirey-editor-infants"
            value={state.infants}
            onChange={(e) => onChange({ infants: Math.max(0, Number(e.target.value) || 0) })}
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
      </div>
      <label className="inline-flex items-center gap-2 text-xs font-medium text-[#18282A] cursor-pointer">
        <input
          type="checkbox"
          checked={state.includePhotography}
          onChange={(e) => onChange({ includePhotography: e.target.checked })}
        />
        <span>Include Photography Package</span>
      </label>
    </div>
  );
}
