"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type {
  BuilderAvailabilityDate,
  BuilderScheduleDetails,
  BuilderTimeSlotItem,
} from "../../../types/product-builder";

export interface AvailabilitySectionProps {
  timeSlots: BuilderTimeSlotItem[];
  scheduleDetails: BuilderScheduleDetails;
  availability: BuilderAvailabilityDate[];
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
  onChangeTimeSlots,
  onChangeScheduleDetails,
  onChangeAvailability,
}: AvailabilitySectionProps) {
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

      {/* Departure Sessions (ServiceTimeSlot) */}
      <div className="rounded-2xl border border-[#E5EAED] bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-[#18282A]">Departure Sessions</h3>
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
