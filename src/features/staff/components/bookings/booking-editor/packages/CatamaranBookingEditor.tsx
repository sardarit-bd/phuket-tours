"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import type { CatamaranEditorState } from "../types";

export interface CatamaranBookingEditorProps {
  state: CatamaranEditorState;
  onChange: (patch: Partial<CatamaranEditorState>) => void;
}

export function CatamaranBookingEditor({ state, onChange }: CatamaranBookingEditorProps) {
  return (
    <div
      data-testid="catamaran-booking-editor"
      className="rounded-xl border border-cyan-200 bg-cyan-50/30 p-4 space-y-3"
    >
      <div className="text-xs font-semibold uppercase tracking-wide text-cyan-800">
        Catamaran Booking Configuration
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-slate-700">Program ID</label>
          <Input
            value={state.packageId}
            onChange={(e) => onChange({ packageId: e.target.value })}
            placeholder="Program ID"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-700">Destination ID (optional)</label>
          <Input
            value={state.destinationId ?? ""}
            onChange={(e) => onChange({ destinationId: e.target.value || null })}
            placeholder="Destination ID"
          />
        </div>
        <div>
          <label className="text-xs font-medium text-slate-700">Departure Schedule</label>
          <Input
            value={state.departureSchedule ?? ""}
            onChange={(e) => onChange({ departureSchedule: e.target.value || null })}
            placeholder="e.g. 09:00 - 13:00"
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-xs font-medium text-slate-700">Adults</label>
            <Input
              type="number"
              min={1}
              value={state.adults}
              onChange={(e) => onChange({ adults: Math.max(1, Number(e.target.value) || 1) })}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Children</label>
            <Input
              type="number"
              min={0}
              value={state.children}
              onChange={(e) => onChange({ children: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-700">Infants</label>
            <Input
              type="number"
              min={0}
              value={state.infants}
              onChange={(e) => onChange({ infants: Math.max(0, Number(e.target.value) || 0) })}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
