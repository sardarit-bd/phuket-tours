"use client";

import * as React from "react";
import { Ship } from "lucide-react";
import type { BookingPackageOption, JetSkiEditorState } from "../types";

export interface JetSkiBookingEditorProps {
  state: JetSkiEditorState;
  packages: BookingPackageOption[];
  currency: string;
  onChange: (patch: Partial<Omit<JetSkiEditorState, "type">>) => void;
}

export function JetSkiBookingEditor({
  state,
  packages,
  currency,
  onChange,
}: JetSkiBookingEditorProps) {
  return (
    <div data-testid="jetski-booking-editor" className="space-y-3 border-t border-[#E5EAED] pt-4">
      <div className="flex items-center gap-1.5 text-xs font-bold text-[#18282A] uppercase tracking-wider">
        <Ship className="h-3.5 w-3.5 text-[#176779]" />
        <span>Jet Ski Model &amp; Safari Package</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {packages.map((pkg) => {
          const isSelected = state.packageId === pkg.id;
          return (
            <button
              key={pkg.id}
              type="button"
              onClick={() => onChange({ packageId: pkg.id })}
              className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                isSelected
                  ? "border-[#176779] bg-[#F2F9FA]"
                  : "border-[#E5EAED] bg-white hover:border-[#C5D1D6]"
              }`}
            >
              <div className="text-xs font-bold text-[#18282A]">{pkg.name}</div>
              <div className="text-[11px] font-semibold text-[#176779] mt-0.5">
                {currency} {Number(pkg.sellingPrice).toLocaleString()}
              </div>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Number of Jet Skis</span>
          <input
            type="number"
            min={1}
            max={20}
            data-testid="jetski-editor-quantity"
            value={state.packageQuantity}
            onChange={(e) =>
              onChange({ packageQuantity: Math.max(1, Number(e.target.value) || 1) })
            }
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Number of Riders</span>
          <input
            type="number"
            min={1}
            max={state.packageQuantity * 2}
            data-testid="jetski-editor-riders"
            value={state.riders}
            onChange={(e) => onChange({ riders: Math.max(1, Number(e.target.value) || 1) })}
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
      </div>
      <div
        data-testid="jetski-editor-insurance-controls"
        className="rounded-xl border border-[#DCE5E7] bg-[#F8FAFC] p-3 space-y-2.5 text-xs"
      >
        <label className="flex items-center justify-between gap-2 cursor-pointer">
          <span className="font-bold text-[#18282A]">Jet Ski Damage Insurance</span>
          <input
            type="checkbox"
            checked={Boolean(state.includeJetskiInsurance)}
            onChange={(e) => onChange({ includeJetskiInsurance: e.target.checked })}
            data-testid="jetski-editor-insurance-toggle"
            className="h-4 w-4 rounded border-slate-300"
          />
        </label>
        {state.includeJetskiInsurance && (
          <label className="flex items-center justify-between gap-2">
            <span className="text-[#74818A]">Insurance Price Override ({currency}, optional)</span>
            <input
              type="number"
              min={0}
              value={state.jetskiInsurancePriceOverride ?? ""}
              onChange={(e) =>
                onChange({
                  jetskiInsurancePriceOverride:
                    e.target.value.trim() === "" ? null : Math.max(0, Number(e.target.value) || 0),
                })
              }
              placeholder="Default"
              data-testid="jetski-editor-insurance-price-input"
              className="w-24 rounded-lg border border-[#DCE5E7] bg-white px-2 py-1 text-right font-semibold"
            />
          </label>
        )}
      </div>
    </div>
  );
}
