"use client";

import * as React from "react";
import { Minus, Plus } from "lucide-react";
import type { AtvDurationOptionItem, AtvEditorState } from "../types";

export interface AtvBookingEditorProps {
  state: AtvEditorState;
  durationOptions: AtvDurationOptionItem[];
  maxCapacityPerAtv?: number;
  onChange: (patch: Partial<Omit<AtvEditorState, "type">>) => void;
}

function QuantityRow({
  label,
  sublabel,
  value,
  min,
  max,
  onChange,
  testIdPrefix,
}: {
  label: string;
  sublabel: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
  testIdPrefix: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFC] p-3">
      <div>
        <span className="text-xs font-bold text-[#18282A] block">{label}</span>
        <span className="text-[11px] text-[#74818A]">{sublabel}</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={value <= min}
          onClick={() => onChange(Math.max(min, value - 1))}
          data-testid={`${testIdPrefix}-dec`}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E5EAED] bg-white text-[#18282A] disabled:opacity-40 cursor-pointer"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span
          className="text-sm font-bold text-[#18282A] min-w-[24px] text-center"
          data-testid={`${testIdPrefix}-count`}
        >
          {value}
        </span>
        <button
          type="button"
          disabled={value >= max}
          onClick={() => onChange(Math.min(max, value + 1))}
          data-testid={`${testIdPrefix}-inc`}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E5EAED] bg-white text-[#18282A] disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function AtvBookingEditor({
  state,
  durationOptions,
  maxCapacityPerAtv = 2,
  onChange,
}: AtvBookingEditorProps) {
  const selectedDuration = durationOptions.find((o) => o.id === state.durationOptionId);
  const maxPassengers = state.riderQuantity * maxCapacityPerAtv;

  return (
    <div data-testid="atv-booking-editor" className="space-y-3 border-t border-[#E5EAED] pt-4">
      <div className="text-xs font-bold text-[#18282A] uppercase tracking-wider">
        ATV Duration &amp; Booking Configuration
      </div>

      {durationOptions.length > 0 ? (
        <>
          <div>
            <label
              htmlFor="atv-editor-duration-select"
              className="text-[11px] font-semibold text-[#74818A] uppercase tracking-wider block mb-1.5"
            >
              Selected Duration
            </label>
            <select
              id="atv-editor-duration-select"
              data-testid="amend-atv-duration-select"
              value={state.durationOptionId}
              onChange={(e) => onChange({ durationOptionId: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-[#18282A] focus:border-[#176779] focus:outline-none"
            >
              <option value="">Select duration...</option>
              {durationOptions.map((opt) => {
                const label =
                  opt.label ||
                  `${opt.durationValue} ${
                    opt.durationUnit === "HOURS"
                      ? opt.durationValue === 1
                        ? "Hour"
                        : "Hours"
                      : "Minutes"
                  }`;
                return (
                  <option key={opt.id} value={opt.id}>
                    {label} — Rider ฿{Number(opt.driverPrice).toLocaleString()} / Passenger ฿
                    {Number(opt.passengerPrice).toLocaleString()}
                  </option>
                );
              })}
            </select>

            {selectedDuration && (
              <div
                data-testid="amend-atv-duration-preview"
                className="mt-2 rounded-lg bg-[#F8FAFC] border border-[#E5EAED] px-3 py-2 text-xs text-[#18282A] flex flex-wrap items-center justify-between gap-2"
              >
                <span>
                  Route / Experience:{" "}
                  <strong>{selectedDuration.routeDescription || "Standard"}</strong>
                </span>
                <span>
                  Rider: ฿{Number(selectedDuration.driverPrice).toLocaleString()} · Passenger: ฿
                  {Number(selectedDuration.passengerPrice).toLocaleString()} · Est. Total:{" "}
                  <strong>
                    ฿
                    {(
                      state.riderQuantity * Number(selectedDuration.driverPrice) +
                      state.passengerQuantity * Number(selectedDuration.passengerPrice)
                    ).toLocaleString()}
                  </strong>
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <QuantityRow
              label="Rider Quantity"
              sublabel={
                selectedDuration
                  ? `฿${Number(selectedDuration.driverPrice).toLocaleString()} / Rider`
                  : "At least 1 Rider"
              }
              value={state.riderQuantity}
              min={1}
              max={20}
              onChange={(next) =>
                onChange({
                  riderQuantity: next,
                  passengerQuantity: Math.min(state.passengerQuantity, next * maxCapacityPerAtv),
                  legacyChildQuantity: 0,
                })
              }
              testIdPrefix="amend-atv-rider"
            />
            <QuantityRow
              label="Passenger Quantity"
              sublabel={
                selectedDuration
                  ? `฿${Number(selectedDuration.passengerPrice).toLocaleString()} / Passenger`
                  : "0 or more"
              }
              value={state.passengerQuantity}
              min={0}
              max={maxPassengers}
              onChange={(next) =>
                onChange({ passengerQuantity: next, legacyChildQuantity: 0 })
              }
              testIdPrefix="amend-atv-passenger"
            />
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <QuantityRow
            label="ATV Quantity"
            sublabel={`Max ${maxCapacityPerAtv} Pax / ATV`}
            value={state.riderQuantity}
            min={1}
            max={20}
            onChange={(next) => onChange({ riderQuantity: next })}
            testIdPrefix="amend-atv-quantity"
          />
          <QuantityRow
            label="Adult Quantity"
            sublabel="0 or more"
            value={state.passengerQuantity}
            min={0}
            max={Math.max(0, maxPassengers - state.legacyChildQuantity)}
            onChange={(next) => onChange({ passengerQuantity: next })}
            testIdPrefix="amend-atv-adults"
          />
          <QuantityRow
            label="Child Quantity"
            sublabel="0 or more"
            value={state.legacyChildQuantity}
            min={0}
            max={Math.max(0, maxPassengers - state.passengerQuantity)}
            onChange={(next) => onChange({ legacyChildQuantity: next })}
            testIdPrefix="amend-atv-children"
          />
        </div>
      )}
    </div>
  );
}
