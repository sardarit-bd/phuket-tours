"use client";

import * as React from "react";
import type { TourPackageEditorState } from "../types";

export interface TourPackageBookingEditorProps {
  state: TourPackageEditorState;
  onChange: (patch: Partial<Omit<TourPackageEditorState, "type">>) => void;
}

export function TourPackageBookingEditor({
  state,
  onChange,
}: TourPackageBookingEditorProps) {
  return (
    <div data-testid="tour-package-booking-editor" className="space-y-3 border-t border-[#E5EAED] pt-4">
      <div className="text-xs font-bold text-[#18282A] uppercase tracking-wider">
        Tour Package Guests &amp; Options
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
          <span className="font-bold text-[#18282A]">Adults</span>
          <input
            type="number"
            min={1}
            data-testid="tour-package-editor-adults"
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
            data-testid="tour-package-editor-children"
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
            data-testid="tour-package-editor-infants"
            value={state.infants}
            onChange={(e) => onChange({ infants: Math.max(0, Number(e.target.value) || 0) })}
            className="w-16 rounded border border-[#D5DDE2] bg-white px-2 py-1 text-center font-bold"
          />
        </label>
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-[#18282A]">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={state.includeLanguageGuide}
            onChange={(e) => onChange({ includeLanguageGuide: e.target.checked })}
          />
          <span>Language Guide</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={state.isPrivateTransfer}
            onChange={(e) => onChange({ isPrivateTransfer: e.target.checked })}
          />
          <span>Private Transfer</span>
        </label>
      </div>
    </div>
  );
}
