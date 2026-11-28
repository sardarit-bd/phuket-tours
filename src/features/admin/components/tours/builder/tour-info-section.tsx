"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import type { BuilderDraftData } from "../../../types/product-builder";
import { RichTextEditor } from "./rich-text-editor";

export interface TourInfoSectionProps {
  data: BuilderDraftData;
  onChange: (updates: Partial<BuilderDraftData>) => void;
}

/**
 * Step 1: Basic Information
 * Strictly limited to Package Name (Service.name) and Description (Service.description).
 */
export function TourInfoSection({ data, onChange }: TourInfoSectionProps) {
  return (
    <div className="space-y-6" data-testid="section-tour-info">
      <div className="space-y-1">
        <h2 className="text-xl font-bold text-[#18282A]">Basic Information</h2>
        <p className="text-sm text-[#74818A]">
          Give your package a clear title and write the full description customers will see.
        </p>
      </div>

      <div className="space-y-6 rounded-2xl border border-[#E5EAED] bg-white p-6">
        <div className="space-y-2">
          <label
            htmlFor="builder-tour-name"
            className="block text-sm font-semibold text-[#18282A]"
          >
            Package Name <span className="text-red-500">*</span>
          </label>
          <Input
            id="builder-tour-name"
            value={data.name}
            onChange={(e) => onChange({ name: e.target.value })}
            placeholder="e.g., 7 Islands Jet Ski Safari Phuket"
            data-testid="input-tour-name"
            className="h-11 rounded-xl border-[#E5EAED] focus:border-[#176779] focus:ring-[#176779]/15"
          />
          <p className="text-xs text-[#74818A]">
            Displayed as the main package headline on the PhuketTours website.
          </p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="builder-tour-description"
            className="block text-sm font-semibold text-[#18282A]"
          >
            Description <span className="text-red-500">*</span>
          </label>
          <RichTextEditor
            id="builder-tour-description"
            value={data.description}
            onChange={(description) => onChange({ description })}
            placeholder="Describe the tour highlights, route, what's included, and what guests should expect..."
            data-testid="input-tour-description"
          />
          <p className="text-xs text-[#74818A]">
            Use headings, bullet lists, and bold text to structure your package overview.
          </p>
        </div>
      </div>
    </div>
  );
}
