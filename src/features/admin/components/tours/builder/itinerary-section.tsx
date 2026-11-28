"use client";

import * as React from "react";
import { Plus, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { BuilderItineraryStop } from "../../../types/product-builder";

export interface ItinerarySectionProps {
  itinerary: BuilderItineraryStop[];
  onChange: (itinerary: BuilderItineraryStop[]) => void;
}

export function ItinerarySection({ itinerary, onChange }: ItinerarySectionProps) {
  const handleAdd = () => {
    onChange([...itinerary, { day: 1, time: "", title: "", description: "" }]);
  };

  const handleUpdate = (idx: number, patch: Partial<BuilderItineraryStop>) => {
    onChange(itinerary.map((stop, i) => (i === idx ? { ...stop, ...patch } : stop)));
  };

  const handleRemove = (idx: number) => {
    onChange(itinerary.filter((_, i) => i !== idx));
  };

  const handleMove = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= itinerary.length) return;
    const copy = [...itinerary];
    const tmp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = tmp;
    onChange(copy);
  };

  return (
    <div className="space-y-6" data-testid="section-itinerary">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#18282A]">Itinerary</h2>
          <p className="text-sm text-[#74818A]">
            Outline the chronological stops and activities included in this package.
          </p>
        </div>
        <Button
          type="button"
          onClick={handleAdd}
          data-testid="add-itinerary-stop"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Activity</span>
        </Button>
      </div>

      {itinerary.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
          <p className="text-sm font-medium text-[#334155]">No itinerary activities yet.</p>
          <p className="mt-1 text-xs text-[#74818A]">
            Add activities in order (e.g., Hotel Pickup, Safety Briefing, Island Stop).
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {itinerary.map((stop, idx) => (
            <div
              key={`stop-${idx}`}
              className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#F1F5F9] pb-3">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F6F8] text-xs font-bold text-[#176779]">
                    {idx + 1}
                  </span>
                  <span className="text-sm font-semibold text-[#18282A]">
                    {stop.title.trim() || `Activity ${idx + 1}`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMove(idx, -1)}
                    disabled={idx === 0}
                    aria-label="Move activity up"
                    className="rounded-lg border border-[#E5EAED] p-1.5 text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMove(idx, 1)}
                    disabled={idx === itinerary.length - 1}
                    aria-label="Move activity down"
                    className="rounded-lg border border-[#E5EAED] p-1.5 text-[#475569] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    aria-label="Remove activity"
                    className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                <div className="sm:col-span-1 space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">Day</label>
                  <Input
                    type="number"
                    min={1}
                    value={stop.day ?? 1}
                    onChange={(e) =>
                      handleUpdate(idx, { day: Math.max(1, Number(e.target.value) || 1) })
                    }
                  />
                </div>
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">Time</label>
                  <Input
                    value={stop.time ?? ""}
                    onChange={(e) => handleUpdate(idx, { time: e.target.value })}
                    placeholder="e.g., 09:00 - 10:30"
                  />
                </div>
                <div className="sm:col-span-3 space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">
                    Activity Title <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={stop.title}
                    onChange={(e) => handleUpdate(idx, { title: e.target.value })}
                    placeholder="e.g., Safety Briefing & Departure"
                  />
                </div>
                <div className="sm:col-span-6 space-y-1">
                  <label className="block text-xs font-semibold text-[#334155]">Description</label>
                  <Input
                    value={stop.description}
                    onChange={(e) => handleUpdate(idx, { description: e.target.value })}
                    placeholder="Short description of what happens at this stop"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
