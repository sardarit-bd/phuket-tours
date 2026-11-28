"use client";

import * as React from "react";
import { RotateCcw, MapPin, Clock, Plus, Trash2, CheckCircle2, Info } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useGetGlobalPickupZonesQuery } from "../../../api/admin-api";
import type {
  BuilderPickupAssignment,
  BuilderTimeSlotItem,
  GlobalPickupZone,
} from "../../../types/product-builder";

export interface PickupTransfersSectionProps {
  assignments: BuilderPickupAssignment[];
  timeSlots?: BuilderTimeSlotItem[];
  onChange: (assignments: BuilderPickupAssignment[]) => void;
  onChangeTimeSlots?: (timeSlots: BuilderTimeSlotItem[]) => void;
}

export function PickupTransfersSection({
  assignments,
  timeSlots = [],
  onChange,
  onChangeTimeSlots,
}: PickupTransfersSectionProps) {
  const { data, isLoading, isError } = useGetGlobalPickupZonesQuery();
  const globalZones: GlobalPickupZone[] = data?.data ?? [];

  const [showOverrides, setShowOverrides] = React.useState(false);
  const [customPeriod, setCustomPeriod] = React.useState<"Morning" | "Afternoon">("Morning");
  const [customTime, setCustomTime] = React.useState("");
  const autoAppliedRef = React.useRef(false);

  const assignmentMap = React.useMemo(() => {
    const map = new Map<string, BuilderPickupAssignment>();
    assignments.forEach((a) => map.set(a.pickupZoneId, a));
    return map;
  }, [assignments]);

  // Auto-apply Standard Pickup Schedule once by default when global zones load and none are assigned yet
  React.useEffect(() => {
    if (!autoAppliedRef.current && globalZones.length > 0 && assignments.length === 0) {
      autoAppliedRef.current = true;
      onChange(
        globalZones.map((zone, idx) => ({
          pickupZoneId: zone.id,
          morningPickupTimeOverride: null,
          afternoonPickupTimeOverride: null,
          surchargeOverride: null,
          privateTransferChargeOverride: null,
          isActive: true,
          sortOrder: idx,
        }))
      );
    }
  }, [globalZones, assignments.length, onChange]);

  const isStandardScheduleActive =
    globalZones.length > 0 &&
    globalZones.every((z) => assignmentMap.has(z.id));

  const handleToggleStandardSchedule = () => {
    if (isStandardScheduleActive) {
      onChange([]);
    } else {
      onChange(
        globalZones.map((zone, idx) => {
          const existing = assignmentMap.get(zone.id);
          return (
            existing ?? {
              pickupZoneId: zone.id,
              morningPickupTimeOverride: null,
              afternoonPickupTimeOverride: null,
              surchargeOverride: null,
              privateTransferChargeOverride: null,
              isActive: true,
              sortOrder: idx,
            }
          );
        })
      );
    }
  };

  const handleToggleZone = (zone: GlobalPickupZone) => {
    if (assignmentMap.has(zone.id)) {
      onChange(
        assignments
          .filter((a) => a.pickupZoneId !== zone.id)
          .map((a, idx) => ({ ...a, sortOrder: idx }))
      );
    } else {
      onChange([
        ...assignments,
        {
          pickupZoneId: zone.id,
          morningPickupTimeOverride: null,
          afternoonPickupTimeOverride: null,
          surchargeOverride: null,
          privateTransferChargeOverride: null,
          isActive: true,
          sortOrder: assignments.length,
        },
      ]);
    }
  };

  const handleUpdateOverride = (
    pickupZoneId: string,
    patch: Partial<BuilderPickupAssignment>
  ) => {
    onChange(
      assignments.map((a) =>
        a.pickupZoneId === pickupZoneId ? { ...a, ...patch } : a
      )
    );
  };

  const handleResetToDefaults = (pickupZoneId: string) => {
    handleUpdateOverride(pickupZoneId, {
      morningPickupTimeOverride: null,
      afternoonPickupTimeOverride: null,
      surchargeOverride: null,
      privateTransferChargeOverride: null,
    });
  };

  const handleAddCustomTime = () => {
    if (!onChangeTimeSlots || !customTime.trim()) return;
    onChangeTimeSlots([
      ...timeSlots,
      {
        name: `${customPeriod} Custom Pickup`,
        departureTime: customTime.trim(),
        capacity: null,
        isActive: true,
        sortOrder: timeSlots.length,
      },
    ]);
    setCustomTime("");
  };

  const handleRemoveCustomTime = (idx: number) => {
    if (!onChangeTimeSlots) return;
    onChangeTimeSlots(
      timeSlots.filter((_, i) => i !== idx).map((s, i) => ({ ...s, sortOrder: i }))
    );
  };

  const formatSurcharge = (zone: GlobalPickupZone) => {
    const amount = Number(zone.surchargeAmount ?? zone.surcharge ?? 0);
    if (!amount || amount <= 0) return "Free";
    return `${amount.toLocaleString()} THB / Van`;
  };

  return (
    <div className="space-y-6" data-testid="section-pickup-transfers">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#18282A]">Pickup &amp; Transfers</h2>
        <p className="text-sm text-[#74818A]">
          Use the shared PhuketTours standard pickup timetable or add custom pickup times for this package.
        </p>
      </div>

      {/* Important Pier Arrival Rules */}
      <div
        data-testid="pier-arrival-rules"
        className="rounded-2xl border border-[#176779]/25 bg-[#E8F6F8] p-4 flex items-start gap-3"
      >
        <Info className="h-4 w-4 text-[#176779] shrink-0 mt-0.5" />
        <div className="text-xs text-[#18282A] space-y-1">
          <p className="font-bold text-[#176779]">Important Pier Arrival Rules (Own Transfer)</p>
          <p>
            <strong>Morning Session:</strong> Guests arranging their own transfer must arrive at the pier before <strong>09:00 AM</strong>.
          </p>
          <p>
            <strong>Afternoon Session:</strong> Guests arranging their own transfer must arrive at the pier before <strong>01:00 PM</strong>.
          </p>
        </div>
      </div>

      {/* Option 1 — Standard Pickup Schedule */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#18282A]">Standard Pickup Schedule</h3>
              {isStandardScheduleActive ? (
                <span
                  data-testid="standard-schedule-applied-badge"
                  className="inline-flex items-center gap-1 rounded-full bg-[#E8F6F8] px-2.5 py-0.5 text-[11px] font-semibold text-[#176779]"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Applied
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleToggleStandardSchedule}
                  disabled={isLoading || globalZones.length === 0}
                  data-testid="use-standard-schedule-button"
                  className="rounded-full bg-[#176779] px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-[#125261] cursor-pointer"
                >
                  Apply All ({globalZones.length})
                </button>
              )}
            </div>
            <p className="text-xs text-[#74818A]">
              The standard {globalZones.length || 14}-area pickup timetable is automatically applied to this package.
            </p>
          </div>

          {globalZones.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowOverrides((prev) => !prev)}
              data-testid="customize-pickup-button"
              className="rounded-xl border-[#E5EAED] px-3 py-1.5 text-xs font-semibold text-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
            >
              {showOverrides ? "Done" : "Customize"}
            </Button>
          )}
        </div>

        {isLoading && (
          <p className="text-xs text-[#74818A]">Loading global pickup zones...</p>
        )}

        {isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
            Unable to load global pickup zones. Please refresh or try again.
          </div>
        )}

        {!isLoading && !isError && globalZones.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#C9D6D8] bg-[#F8FAFB] p-6 text-center">
            <p className="text-sm font-medium text-[#18282A]">No global pickup zones available yet.</p>
          </div>
        )}

        {/* Compact Standard Timetable View */}
        {!isLoading && !isError && globalZones.length > 0 && !showOverrides && (
          <div className="overflow-x-auto rounded-xl border border-[#E5EAED]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFB] text-[#74818A] border-b border-[#E5EAED]">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Area</th>
                  <th className="px-3.5 py-2.5 font-semibold">Morning</th>
                  <th className="px-3.5 py-2.5 font-semibold">Afternoon</th>
                  <th className="px-3.5 py-2.5 font-semibold text-right">Transfer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {globalZones.map((zone) => {
                  const assigned = assignmentMap.get(zone.id);
                  return (
                    <tr
                      key={zone.id}
                      className={assigned ? "bg-[#F7FBFC]" : "bg-white opacity-70"}
                    >
                      <td className="px-3.5 py-2.5 font-medium text-[#18282A]">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(assigned)}
                            onChange={() => handleToggleZone(zone)}
                            data-testid={`toggle-zone-${zone.id}`}
                            className="h-3.5 w-3.5 rounded border-[#C9D6D8] accent-[#176779]"
                          />
                          <span>{zone.zoneName}</span>
                        </label>
                      </td>
                      <td className="px-3.5 py-2.5 text-[#18282A]">
                        {assigned?.morningPickupTimeOverride || zone.morningPickupTime || "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-[#18282A]">
                        {assigned?.afternoonPickupTimeOverride || zone.afternoonPickupTime || "—"}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-semibold text-[#176779]">
                        {assigned?.surchargeOverride !== null &&
                        assigned?.surchargeOverride !== undefined
                          ? `${assigned.surchargeOverride.toLocaleString()} THB`
                          : formatSurcharge(zone)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Detailed Per-Zone Overrides Editor (optional) */}
        {!isLoading && !isError && globalZones.length > 0 && showOverrides && (
          <div className="space-y-3">
            {globalZones.map((zone) => {
              const assigned = assignmentMap.get(zone.id);
              const hasOverrides = Boolean(
                assigned &&
                  (assigned.morningPickupTimeOverride ||
                    assigned.afternoonPickupTimeOverride ||
                    (assigned.surchargeOverride !== null &&
                      assigned.surchargeOverride !== undefined) ||
                    (assigned.privateTransferChargeOverride !== null &&
                      assigned.privateTransferChargeOverride !== undefined))
              );

              return (
                <div
                  key={zone.id}
                  data-testid={`pickup-zone-row-${zone.id}`}
                  className={`rounded-xl border p-4 transition-colors ${
                    assigned
                      ? "border-[#176779]/40 bg-[#F7FBFC]"
                      : "border-[#E5EAED] bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(assigned)}
                        onChange={() => handleToggleZone(zone)}
                        data-testid={`toggle-zone-${zone.id}`}
                        className="h-4 w-4 rounded border-[#C9D6D8] accent-[#176779]"
                      />
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-semibold text-[#18282A]">
                          <MapPin className="h-3.5 w-3.5 text-[#176779]" />
                          <span>{zone.zoneName}</span>
                        </div>
                        <p className="text-xs text-[#74818A] mt-0.5">
                          Global defaults: AM {zone.morningPickupTime || "—"} · PM{" "}
                          {zone.afternoonPickupTime || "—"} · {formatSurcharge(zone)}
                        </p>
                      </div>
                    </label>

                    {assigned && hasOverrides && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleResetToDefaults(zone.id)}
                        data-testid={`reset-zone-${zone.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#176779] border-[#C9D6D8] hover:bg-[#E8F6F8] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Reset to Global Defaults</span>
                      </Button>
                    )}
                  </div>

                  {assigned && (
                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#E3ECEF] pt-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Morning Pickup Override
                        </label>
                        <Input
                          value={assigned.morningPickupTimeOverride ?? ""}
                          onChange={(e) =>
                            handleUpdateOverride(zone.id, {
                              morningPickupTimeOverride: e.target.value.trim()
                                ? e.target.value
                                : null,
                            })
                          }
                          placeholder={zone.morningPickupTime || "Use global default"}
                          data-testid={`override-am-${zone.id}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Afternoon Pickup Override
                        </label>
                        <Input
                          value={assigned.afternoonPickupTimeOverride ?? ""}
                          onChange={(e) =>
                            handleUpdateOverride(zone.id, {
                              afternoonPickupTimeOverride: e.target.value.trim()
                                ? e.target.value
                                : null,
                            })
                          }
                          placeholder={zone.afternoonPickupTime || "Use global default"}
                          data-testid={`override-pm-${zone.id}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Surcharge Override (THB)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={assigned.surchargeOverride ?? ""}
                          onChange={(e) =>
                            handleUpdateOverride(zone.id, {
                              surchargeOverride:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          placeholder={String(zone.surchargeAmount ?? zone.surcharge ?? 0)}
                          data-testid={`override-surcharge-${zone.id}`}
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-[#526069]">
                          Private Transfer Override (THB)
                        </label>
                        <Input
                          type="number"
                          min={0}
                          value={assigned.privateTransferChargeOverride ?? ""}
                          onChange={(e) =>
                            handleUpdateOverride(zone.id, {
                              privateTransferChargeOverride:
                                e.target.value === "" ? null : Number(e.target.value),
                            })
                          }
                          placeholder={String(
                            zone.privateTransferCharge ?? zone.privateTransferPrice ?? 0
                          )}
                          data-testid={`override-private-${zone.id}`}
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Option 2 — Add Custom Pickup Times */}
      {onChangeTimeSlots && (
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-[#18282A]">
              Option 2 — Add Custom Pickup Times (Optional)
            </h3>
            <p className="text-xs text-[#74818A] mt-0.5">
              Add extra package-specific pickup/departure times without modifying the global standard schedule.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="flex rounded-xl border border-[#E5EAED] p-1 bg-[#F8FAFB] shrink-0">
              {(["Morning", "Afternoon"] as const).map((period) => (
                <button
                  key={period}
                  type="button"
                  onClick={() => setCustomPeriod(period)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                    customPeriod === period
                      ? "bg-[#176779] text-white"
                      : "text-[#74818A] hover:text-[#18282A]"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>

            <Input
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              placeholder="e.g., 09:30 AM or 14:00"
              data-testid="custom-pickup-time-input"
              className="sm:max-w-xs"
            />

            <Button
              type="button"
              onClick={handleAddCustomTime}
              disabled={!customTime.trim()}
              data-testid="add-custom-pickup-time-button"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Custom Time</span>
            </Button>
          </div>

          {timeSlots.length > 0 && (
            <div className="space-y-2 pt-1">
              {timeSlots.map((slot, idx) => (
                <div
                  key={slot.id ?? `custom-slot-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E5EAED] bg-[#F8FAFB] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2 text-[#18282A]">
                    <Clock className="h-3.5 w-3.5 text-[#176779]" />
                    <span className="font-semibold">{slot.name}</span>
                    <span className="text-[#74818A]">· {slot.departureTime}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomTime(idx)}
                    aria-label={`Remove ${slot.name}`}
                    className="rounded-lg border border-red-200 bg-white p-1 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
