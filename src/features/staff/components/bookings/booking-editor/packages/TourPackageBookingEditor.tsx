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
        <div
          data-testid="tour-package-editor-adults"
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
          data-testid="tour-package-editor-children"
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
          data-testid="tour-package-editor-infants"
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
