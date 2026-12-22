"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { TourCategoriesField } from "./tour-categories-field";
import { OperatorSelectField } from "../operator-select-field";
import type { BuilderDraftData, BuilderPackageType } from "../../../types/product-builder";
import { RichTextEditor } from "./rich-text-editor";
import { DurationPickerField } from "@/features/tours/components/duration-picker-field";
import { getDurationCategory } from "@/features/tours/utils/duration-converter";

export const PACKAGE_NAME_PLACEHOLDERS: Record<BuilderPackageType, string> = {
  TOUR_PACKAGE: "e.g., Phi Phi Island Tour Phuket",
  AQUATHRILL: "e.g., Self-Drive Mini Speedboat Tour Phuket",
  JETSKI: "e.g., 7 Islands Jet Ski Safari Phuket",
  ATV: "e.g., Phuket ATV Adventure Tour",
  BUGGY: "e.g., Karon Jungle Buggy Tour",
  SIREY_ELEPHANTS: "e.g., Sirey Elephant Feed and Care Experience",
  CATAMARAN: "e.g., Luxury Catamaran Island Charter Phuket",
};

export const GROUP_SIZE_PLACEHOLDERS: Record<BuilderPackageType, string> = {
  TOUR_PACKAGE: "e.g., 1 to 25 Travelers",
  AQUATHRILL: "e.g., 1 to 6 Travelers per Boat",
  JETSKI: "e.g., 1 to 2 Riders per Jetski",
  ATV: "e.g., 1 to 2 Riders per ATV",
  BUGGY: "e.g., 1 to 2 Guests per Buggy",
  SIREY_ELEPHANTS: "e.g., 1 to 20 Guests per Session",
  CATAMARAN: "e.g., Private Charter up to 20 Guests",
};

export interface TourInfoSectionProps {
  data: BuilderDraftData;
  packageType?: BuilderPackageType;
  onChange: (updates: Partial<BuilderDraftData>) => void;
}

/**
 * Step 1: Basic Information
 * Strictly limited to Package Name (Service.name) and Description (Service.description).
 */
export function TourInfoSection({
  data,
  packageType = "JETSKI",
  onChange,
}: TourInfoSectionProps) {
  const namePlaceholder =
    PACKAGE_NAME_PLACEHOLDERS[packageType] || PACKAGE_NAME_PLACEHOLDERS.JETSKI;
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
            placeholder={namePlaceholder}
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

        {/* Shared Centralized Tour Categories Multi-Select across all 6 Package Builders */}
        <TourCategoriesField
          metadata={data.metadata}
          onChange={({ categories, categoryIds, tourType }) => {
            onChange({
              metadata: {
                ...data.metadata,
                categories,
                categoryIds,
                tourType,
              },
            });
          }}
        />

        {/* Operator / Provider & Group Size across all Package Builders */}
        <div className="grid grid-cols-1 gap-4 pt-4 border-t border-[#EEF2F3] sm:grid-cols-2">
          <div className="space-y-2">
            <label
              htmlFor="builder-tour-provider"
              className="block text-sm font-semibold text-[#18282A]"
            >
              Operator / Provider
            </label>
            <OperatorSelectField
              id="builder-tour-provider"
              providerName={data.providerName ?? ""}
              providerId={data.providerId ?? ""}
              onChange={({ providerName, providerId }) =>
                onChange({ providerName, providerId })
              }
              placeholder="e.g., Andaman Speedboats Co."
              testId="input-tour-provider"
            />
            <p className="text-xs text-[#74818A]">
              Assigned tour operator or supplier displayed in Admin Tour Details.
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="builder-tour-group-size"
              className="block text-sm font-semibold text-[#18282A]"
            >
              Group Size
            </label>
            <Input
              id="builder-tour-group-size"
              value={(data.metadata?.groupSize as string) ?? ""}
              onChange={(e) =>
                onChange({
                  metadata: {
                    ...data.metadata,
                    groupSize: e.target.value,
                  },
                })
              }
              placeholder={
                GROUP_SIZE_PLACEHOLDERS[packageType] ||
                GROUP_SIZE_PLACEHOLDERS.TOUR_PACKAGE
              }
              data-testid="input-tour-group-size"
              className="h-11 rounded-xl border-[#E5EAED] focus:border-[#176779] focus:ring-[#176779]/15"
            />
            <p className="text-xs text-[#74818A]">
              Standard or private group capacity shown to guests and admins.
            </p>
          </div>
        </div>

        {/* User-friendly Duration for General Tour Packages */}
        {packageType === "TOUR_PACKAGE" && (
          <div className="pt-4 border-t border-[#EEF2F3]">
            <DurationPickerField
              id="builder-general-duration"
              label="Tour Duration"
              description="Select the overall duration of this general tour (e.g., 1 Day, 2 Days, 6 Hours, 8 Hours)."
              value={
                (data.metadata?.duration as string) ||
                (data.metadata?.durationCategory as string) ||
                "1 Day"
              }
              allowedUnits={["Hours", "Days"]}
              defaultUnit="Days"
              onChange={({ formatted, value, unit }) => {
                const category = getDurationCategory(value, unit);
                onChange({
                  metadata: {
                    ...data.metadata,
                    duration: formatted,
                    durationCategory: category,
                  },
                });
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
