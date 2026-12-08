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
        <div
          data-testid="sirey-editor-adults"
          className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3"
        >
          <span className="font-bold text-[#18282A]">Adults</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="amend-adults-decrement"
              disabled={state.adults <= 1}
              onClick={() => onChange({ adults: Math.max(1, state.adults - 1) })}
              className="h-6 w-6 rounded border border-[#D5DDE2] bg-white font-bold disabled:opacity-40 cursor-pointer"
            >
              -
            </button>
            <span data-testid="amend-adults-count" className="min-w-[20px] text-center font-bold">
              {state.adults}
            </span>
            <button
              type="button"
              data-testid="amend-adults-increment"
              onClick={() => onChange({ adults: state.adults + 1 })}
              className="h-6 w-6 rounded border border-[#D5DDE2] bg-white font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
        <div
          data-testid="sirey-editor-children"
          className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3"
        >
          <span className="font-bold text-[#18282A]">Children</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="amend-children-decrement"
              disabled={state.children <= 0}
              onClick={() => onChange({ children: Math.max(0, state.children - 1) })}
              className="h-6 w-6 rounded border border-[#D5DDE2] bg-white font-bold disabled:opacity-40 cursor-pointer"
            >
              -
            </button>
            <span data-testid="amend-children-count" className="min-w-[20px] text-center font-bold">
              {state.children}
            </span>
            <button
              type="button"
              data-testid="amend-children-increment"
              onClick={() => onChange({ children: state.children + 1 })}
              className="h-6 w-6 rounded border border-[#D5DDE2] bg-white font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
        <div
          data-testid="sirey-editor-infants"
          className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3"
        >
          <span className="font-bold text-[#18282A]">Infants</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="amend-infants-decrement"
              disabled={state.infants <= 0}
              onClick={() => onChange({ infants: Math.max(0, state.infants - 1) })}
              className="h-6 w-6 rounded border border-[#D5DDE2] bg-white font-bold disabled:opacity-40 cursor-pointer"
            >
              -
            </button>
            <span data-testid="amend-infants-count" className="min-w-[20px] text-center font-bold">
              {state.infants}
            </span>
            <button
              type="button"
              data-testid="amend-infants-increment"
              onClick={() => onChange({ infants: state.infants + 1 })}
              className="h-6 w-6 rounded border border-[#D5DDE2] bg-white font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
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
