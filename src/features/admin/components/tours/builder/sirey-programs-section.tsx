"use client";

import * as React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  SireyElephantsConfig,
  SireyProgramConfig,
} from "../../../types/product-builder";

export const DEFAULT_SIREY_ELEPHANTS_CONFIG: SireyElephantsConfig = {
  programs: [
    {
      id: "program-a-feed-and-care",
      name: "Program A — Feed and Care",
      description:
        "Make Vitamin balls, feed elephants, enjoy fresh seasonal fruit with sea view at Sea Café.",
      duration: "45 minutes – 1 hour",
      availability: "Daily, 09:00 AM – 05:00 PM",
      activities: [
        "Make vitamin balls",
        "Feed elephants",
        "Walk alongside elephants",
        "Enjoy the sea view",
      ],
      adultSellingPrice: 900,
      childSellingPrice: 900,
      adultNetPrice: 600,
      childNetPrice: 600,
    },
    {
      id: "program-b-feed-and-bathe",
      name: "Program B — Feed and Bathe at the Private Beach",
      description:
        "Make Vitamin balls, feed and walk with elephants, enjoy the private beach, bathe elephants and enjoy seasonal fruit and Thai food.",
      duration: "2.5 hours",
      availability: "Daily, 09:30 AM – 01:30 PM",
      activities: [
        "Make vitamin balls",
        "Feed elephants",
        "Private beach access",
        "Bathe and play with elephants",
      ],
      adultSellingPrice: 2900,
      childSellingPrice: 2500,
      adultNetPrice: 1500,
      childNetPrice: 1200,
    },
  ],
  photography: {
    enabled: true,
    startingPrice: 300,
    price: 300,
  },
  privateVanPriceRange: "THB 2,000–3,000",
  privateVanPrice: null,
  privateVanMaxCapacity: 10,
};

export interface SireyProgramsSectionProps {
  config?: SireyElephantsConfig;
  onChange: (next: SireyElephantsConfig) => void;
}

export function SireyProgramsSection({
  config,
  onChange,
}: SireyProgramsSectionProps) {
  const current = config ?? DEFAULT_SIREY_ELEPHANTS_CONFIG;
  const programs = current.programs?.length
    ? current.programs
    : DEFAULT_SIREY_ELEPHANTS_CONFIG.programs;

  const updateProgram = (idx: number, patch: Partial<SireyProgramConfig>) => {
    onChange({
      ...current,
      programs: programs.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    });
  };

  const addProgram = () => {
    onChange({
      ...current,
      programs: [
        ...programs,
        {
          id: `program-${Date.now()}`,
          name: "",
          duration: "",
          availability: "",
          activities: [],
          adultSellingPrice: 0,
          childSellingPrice: 0,
          adultNetPrice: null,
          childNetPrice: null,
        },
      ],
    });
  };

  const removeProgram = (idx: number) => {
    if (programs.length <= 1) return;
    onChange({
      ...current,
      programs: programs.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="space-y-6" data-testid="section-sirey-programs">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#18282A]">Elephant Programs</h2>
          <p className="text-sm text-[#74818A]">
            Configure Program A (Feed and Care) and Program B (Feed and Bathe at the Private Beach) independently.
          </p>
        </div>
        <Button
          type="button"
          onClick={addProgram}
          data-testid="add-sirey-program-button"
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#176779] px-4 py-2 text-xs font-semibold text-white hover:bg-[#125261] cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add Program</span>
        </Button>
      </div>

      <div className="space-y-4">
        {programs.map((prog, idx) => (
          <div
            key={prog.id || idx}
            data-testid={`sirey-program-card-${idx}`}
            className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F6F8] text-xs font-bold text-[#176779]">
                  {idx + 1}
                </span>
                <span className="text-sm font-semibold text-[#18282A]">
                  {prog.name.trim() || `Elephant Program ${idx + 1}`}
                </span>
              </div>
              {programs.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeProgram(idx)}
                  aria-label="Remove program"
                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#334155]">
                  Program Name <span className="text-red-500">*</span>
                </label>
                <Input
                  value={prog.name}
                  onChange={(e) => updateProgram(idx, { name: e.target.value })}
                  placeholder="e.g., Program A — Feed and Care"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#334155]">
                  Duration <span className="text-red-500">*</span>
                </label>
                <Input
                  value={prog.duration}
                  onChange={(e) => updateProgram(idx, { duration: e.target.value })}
                  placeholder="e.g., 45 minutes – 1 hour"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-[#334155]">
                  Daily Availability
                </label>
                <Input
                  value={prog.availability}
                  onChange={(e) => updateProgram(idx, { availability: e.target.value })}
                  placeholder="e.g., Daily, 09:00 AM – 05:00 PM"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#334155]">
                Program Description
              </label>
              <textarea
                rows={2}
                value={prog.description ?? ""}
                onChange={(e) => updateProgram(idx, { description: e.target.value })}
                placeholder="Describe the program experience and what guests will do..."
                data-testid={`sirey-program-description-${idx}`}
                className="w-full rounded-xl border border-[#E5EAED] bg-white px-3 py-2 text-xs text-[#18282A] focus:border-[#176779] focus:outline-none focus:ring-2 focus:ring-[#176779]/15"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-[#334155]">
                Activities (comma-separated)
              </label>
              <Input
                value={prog.activities.join(", ")}
                onChange={(e) =>
                  updateProgram(idx, {
                    activities: e.target.value
                      .split(",")
                      .map((a) => a.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="Make vitamin balls, Feed elephants, Walk alongside elephants"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
