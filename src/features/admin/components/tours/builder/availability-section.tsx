"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type {
  BuilderAvailabilityDate,
  BuilderOperatingHoursItem,
  BuilderPackageType,
  BuilderScheduleDetails,
  BuilderTimeSlotItem,
  SireyProgramConfig,
} from "../../../types/product-builder";

export interface AvailabilitySectionProps {
  timeSlots: BuilderTimeSlotItem[];
  scheduleDetails: BuilderScheduleDetails;
  availability: BuilderAvailabilityDate[];
  packageType?: BuilderPackageType;
  sireyPrograms?: SireyProgramConfig[];
  onChangeSireyPrograms?: (programs: SireyProgramConfig[]) => void;
  onChangeTimeSlots: (timeSlots: BuilderTimeSlotItem[]) => void;
  onChangeScheduleDetails: (scheduleDetails: BuilderScheduleDetails) => void;
  onChangeAvailability: (availability: BuilderAvailabilityDate[]) => void;
}

const DAYS = [
  { value: 0, label: "Sun" },
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
];

export function AvailabilitySection({
  timeSlots,
  scheduleDetails,
  availability,
  packageType = "JETSKI",
  sireyPrograms,
  onChangeSireyPrograms,
  onChangeTimeSlots,
  onChangeScheduleDetails,
  onChangeAvailability,
}: AvailabilitySectionProps) {
  const isSirey = packageType === "SIREY_ELEPHANTS";
  const sessionHeading =
    packageType === "JETSKI"
      ? "Safari Departure Sessions"
      : packageType === "AQUATHRILL"
        ? "Boat Departure Sessions"
        : packageType === "ATV"
          ? "ATV Departure Sessions"
          : packageType === "BUGGY"
            ? "Buggy Departure Sessions"
            : "Departure Sessions";
  const handleAddSlot = () => {
    onChangeTimeSlots([
      ...timeSlots,
      {
        name: "",
        departureTime: "09:00",
        capacity: 10,
        isActive: true,
        sortOrder: timeSlots.length,
      },
    ]);
  };

  const handleUpdateSlot = (idx: number, patch: Partial<BuilderTimeSlotItem>) => {
    onChangeTimeSlots(timeSlots.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleRemoveSlot = (idx: number) => {
    onChangeTimeSlots(
      timeSlots.filter((_, i) => i !== idx).map((s, i) => ({ ...s, sortOrder: i }))
    );
  };

  const toggleDay = (day: number) => {
    const exists = scheduleDetails.daysOfWeek.includes(day);
    const next = exists
      ? scheduleDetails.daysOfWeek.filter((d) => d !== day)
      : [...scheduleDetails.daysOfWeek, day].sort();
    onChangeScheduleDetails({
      ...scheduleDetails,
      isDaily: next.length === 7,
      daysOfWeek: next,
    });
  };

  const handleAddDateOverride = () => {
    const today = new Date().toISOString().slice(0, 10);
    onChangeAvailability([
      ...availability,
      { date: today, isAvailable: true, capacity: 10 },
    ]);
  };

  const handleUpdateDate = (idx: number, patch: Partial<BuilderAvailabilityDate>) => {
    onChangeAvailability(availability.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  };

  const handleRemoveDate = (idx: number) => {
    onChangeAvailability(availability.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6" data-testid="section-availability">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#18282A]">Availability</h2>
        <p className="text-sm text-[#74818A]">
          Set departure sessions, weekly operating days, and date-specific capacity overrides.
        </p>
      </div>

      {/* Dynamic Repeatable Program-Specific Operating Hours Cards (persisted in scheduleDetails.programOperatingHours) */}
      {isSirey ? (() => {
        const DEFAULT_SIREY_OPERATING_HOURS: BuilderOperatingHoursItem[] = [
          {
            id: "sirey-oh-program-a",
            programName: "Program A — Feed and Care",
            duration: "45 minutes – 1 hour",
            daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
            startTime: "09:00",
            endTime: "17:00",
          },
          {
            id: "sirey-oh-program-b",
            programName: "Program B — Feed and Bathe at the Private Beach",
            duration: "2.5 hours",
            daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
            startTime: "09:30",
            endTime: "13:30",
          },
        ];

        const items: BuilderOperatingHoursItem[] =
          scheduleDetails.programOperatingHours !== undefined
            ? scheduleDetails.programOperatingHours
            : DEFAULT_SIREY_OPERATING_HOURS;

        const updateItems = (next: BuilderOperatingHoursItem[]) => {
          onChangeScheduleDetails({
            ...scheduleDetails,
            programOperatingHours: next,
          });
        };

        const addOperatingHoursCard = () => {
          updateItems([
            ...items,
            {
              id: `oh-${Date.now()}-${items.length}`,
              programName: "",
              duration: "",
              daysOfWeek: [0, 1, 2, 3, 4, 5, 6],
              startTime: "",
              endTime: "",
            },
          ]);
        };

        const updateCard = (idx: number, patch: Partial<BuilderOperatingHoursItem>) => {
          updateItems(items.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
        };

        const removeCard = (idx: number) => {
          updateItems(items.filter((_, i) => i !== idx));
        };

        const toggleCardDay = (idx: number, day: number) => {
          const cur = items[idx]?.daysOfWeek ?? [];
          const nextDays = cur.includes(day)
            ? cur.filter((d) => d !== day)
            : [...cur, day].sort();
          updateCard(idx, { daysOfWeek: nextDays });
        };

        return (
          <div className="space-y-4" data-testid="program-operating-hours-section">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-[#18282A]">
                Program-Specific Operating Hours
              </h3>
              <p className="text-xs text-[#74818A]">
                Configure operating days, start time, and end time for each program. Morning and Afternoon pickup schedules remain separate in Step 5.
              </p>
            </div>

            {items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-6 text-center text-xs text-[#74818A]">
                No operating hours configured yet. Click &ldquo;+ Add Operating Hours&rdquo; below to add a configuration.
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((card, idx) => (
                  <div
                    key={card.id || idx}
                    data-testid={`operating-hours-card-${idx}`}
                    className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                      <span className="text-sm font-bold text-[#18282A]">
                        {card.programName.trim() || `Operating Hours #${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCard(idx)}
                        aria-label="Remove operating hours"
                        data-testid={`remove-operating-hours-${idx}`}
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-[#334155]">
                          Program Name / Title
                        </label>
                        <Input
                          value={card.programName}
                          onChange={(e) => updateCard(idx, { programName: e.target.value })}
                          placeholder="e.g., Feed and Care"
                          data-testid={`operating-hours-name-${idx}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-[#334155]">
                          Duration
                        </label>
                        <Input
                          value={card.duration ?? ""}
                          onChange={(e) => updateCard(idx, { duration: e.target.value })}
                          placeholder="e.g., 45 minutes – 1 hour"
                          data-testid={`operating-hours-duration-${idx}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-[#334155]">
                          Start Time
                        </label>
                        <Input
                          type="time"
                          value={card.startTime}
                          onChange={(e) => updateCard(idx, { startTime: e.target.value })}
                          data-testid={`operating-hours-start-${idx}`}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-semibold text-[#334155]">
                          End Time
                        </label>
                        <Input
                          type="time"
                          value={card.endTime}
                          onChange={(e) => updateCard(idx, { endTime: e.target.value })}
                          data-testid={`operating-hours-end-${idx}`}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-semibold text-[#334155]">
                        Operating Days (Sun–Sat)
                      </label>
                      <div className="flex flex-wrap gap-1.5">
                        {DAYS.map((d) => {
                          const active = (card.daysOfWeek || []).includes(d.value);
                          return (
                            <button
                              key={d.value}
                              type="button"
                              onClick={() => toggleCardDay(idx, d.value)}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                                active
                                  ? "border-[#176779] bg-[#176779] text-white"
                                  : "border-[#E5EAED] bg-[#F8FAFC] text-[#475569] hover:bg-[#F1F5F9]"
                              }`}
                            >
                              {d.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              onClick={addOperatingHoursCard}
              data-testid="add-operating-hours-btn"
              className="inline-flex items-center gap-1.5 rounded-xl border-[#176779] text-[#176779] hover:bg-[#E8F6F8] text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Operating Hours</span>
            </Button>
          </div>
        );
      })() : (
      /* Departure Sessions (ServiceTimeSlot) */
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#18282A]">{sessionHeading}</h3>
            <p className="text-xs text-[#74818A]">
              Morning or afternoon departure times (existing session IDs are preserved).
            </p>
          </div>
          <Button
            type="button"
            onClick={handleAddSlot}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Session</span>
          </Button>
        </div>

        {timeSlots.length === 0 ? (
          <p className="text-xs text-[#74818A]">No departure sessions configured.</p>
        ) : (
          <div className="space-y-3">
            {timeSlots.map((slot, idx) => (
              <div
                key={slot.id ?? `slot-${idx}`}
                className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5EAED] p-3.5 sm:grid-cols-12 items-end"
              >
                <div className="sm:col-span-5 space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">Session Name</label>
                  <Input
                    value={slot.name}
                    onChange={(e) => handleUpdateSlot(idx, { name: e.target.value })}
                    placeholder="e.g., Morning Session"
                  />
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">Departure Time</label>
                  <Input
                    value={slot.departureTime}
                    onChange={(e) => handleUpdateSlot(idx, { departureTime: e.target.value })}
                    placeholder="09:00"
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">Capacity</label>
                  <Input
                    type="number"
                    min={1}
                    value={slot.capacity ?? ""}
                    onChange={(e) =>
                      handleUpdateSlot(idx, {
                        capacity: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="sm:col-span-2 flex items-center justify-end gap-2">
                  <label className="inline-flex items-center gap-1 text-xs text-[#475569] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={slot.isActive}
                      onChange={(e) => handleUpdateSlot(idx, { isActive: e.target.checked })}
                      className="h-4 w-4 accent-[#176779]"
                    />
                    <span>Active</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveSlot(idx)}
                    aria-label="Remove session"
                    className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      )}

      {/* Operating Days & Hours */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4">
        <h3 className="text-sm font-bold text-[#18282A]">Operating Days &amp; Hours</h3>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => {
            const active = scheduleDetails.daysOfWeek.includes(d.value);
            return (
              <button
                key={d.value}
                type="button"
                onClick={() => toggleDay(d.value)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? "border-[#176779] bg-[#176779] text-white"
                    : "border-[#E5EAED] bg-white text-[#475569] hover:border-[#176779]"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        <div className="max-w-sm space-y-1">
          <label className="block text-xs font-semibold text-[#334155]">
            Operating Hours (optional)
          </label>
          <Input
            value={scheduleDetails.operatingHours ?? ""}
            onChange={(e) =>
              onChangeScheduleDetails({ ...scheduleDetails, operatingHours: e.target.value })
            }
            placeholder="e.g., 08:00 - 17:00 Daily"
          />
        </div>
      </div>

      {/* Date-Specific Overrides (ServiceAvailability) */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#18282A]">Date-Specific Overrides</h3>
            <p className="text-xs text-[#74818A]">
              Block specific dates or override guest capacity for peak days.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleAddDateOverride}
            className="inline-flex items-center gap-1.5 rounded-xl border-[#E5EAED] px-3 py-2 text-xs font-semibold text-[#176779] hover:bg-[#E8F6F8] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Date Override</span>
          </Button>
        </div>

        {availability.length === 0 ? (
          <p className="text-xs text-[#74818A]">No date-specific overrides set.</p>
        ) : (
          <div className="space-y-2.5">
            {availability.map((item, idx) => (
              <div
                key={`date-${idx}`}
                className="grid grid-cols-1 gap-3 rounded-xl border border-[#E5EAED] p-3 sm:grid-cols-12 items-center"
              >
                <div className="sm:col-span-4">
                  <Input
                    type="date"
                    value={item.date}
                    onChange={(e) => handleUpdateDate(idx, { date: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <Input
                    type="number"
                    min={0}
                    value={item.capacity ?? ""}
                    onChange={(e) =>
                      handleUpdateDate(idx, {
                        capacity: e.target.value === "" ? null : Number(e.target.value),
                      })
                    }
                    placeholder="Capacity"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#334155] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.isAvailable}
                      onChange={(e) => handleUpdateDate(idx, { isAvailable: e.target.checked })}
                      className="h-4 w-4 accent-[#176779]"
                    />
                    <span>{item.isAvailable ? "Available" : "Blocked"}</span>
                  </label>
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleRemoveDate(idx)}
                    aria-label="Remove date override"
                    className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
