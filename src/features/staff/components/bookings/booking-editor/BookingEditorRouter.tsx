"use client";

import * as React from "react";
import type {
  AtvDurationOptionItem,
  BookingPackageOption,
  PackageEditorState,
  StrictBookingPackageType,
} from "./types";
import { AtvBookingEditor } from "./packages/AtvBookingEditor";
import { JetSkiBookingEditor } from "./packages/JetSkiBookingEditor";
import { BuggyBookingEditor } from "./packages/BuggyBookingEditor";
import { AquaThrillBookingEditor } from "./packages/AquaThrillBookingEditor";
import { SireyElephantsBookingEditor } from "./packages/SireyElephantsBookingEditor";
import { TourPackageBookingEditor } from "./packages/TourPackageBookingEditor";

export interface BookingEditorRouterProps {
  packageType: StrictBookingPackageType;
  state: PackageEditorState | null;
  packages: BookingPackageOption[];
  atvDurationOptions: AtvDurationOptionItem[];
  currency: string;
  onChange: (nextState: PackageEditorState) => void;
}

/**
 * Exhaustive package-type router for Admin & Staff booking editing.
 * Guarantees each of the 6 supported package types renders ONLY its own editor,
 * and unknown/unsupported types render an explicit safe fallback without
 * inheriting another package type's UI.
 */
export function BookingEditorRouter({
  packageType,
  state,
  packages,
  atvDurationOptions,
  currency,
  onChange,
}: BookingEditorRouterProps) {
  if (packageType === "UNKNOWN" || !state || state.type !== packageType) {
    return (
      <div
        data-testid="unsupported-package-editor"
        className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900"
      >
        Unsupported or unrecognized package type. Package-specific controls are disabled to prevent
        data corruption; only shared traveler and schedule fields may be updated.
      </div>
    );
  }

  switch (state.type) {
    case "ATV":
      return (
        <AtvBookingEditor
          state={state}
          durationOptions={atvDurationOptions}
          onChange={(patch) => onChange({ ...state, ...patch })}
        />
      );
    case "JETSKI":
      return (
        <JetSkiBookingEditor
          state={state}
          packages={packages}
          currency={currency}
          onChange={(patch) => onChange({ ...state, ...patch })}
        />
      );
    case "BUGGY":
      return (
        <BuggyBookingEditor
          state={state}
          packages={packages}
          currency={currency}
          onChange={(patch) => onChange({ ...state, ...patch })}
        />
      );
    case "AQUATHRILL":
      return (
        <AquaThrillBookingEditor
          state={state}
          packages={packages}
          currency={currency}
          onChange={(patch) => onChange({ ...state, ...patch })}
        />
      );
    case "SIREY_ELEPHANTS":
      return (
        <SireyElephantsBookingEditor
          state={state}
          packages={packages}
          currency={currency}
          onChange={(patch) => onChange({ ...state, ...patch })}
        />
      );
    case "TOUR_PACKAGE":
      return (
        <TourPackageBookingEditor
          state={state}
          onChange={(patch) => onChange({ ...state, ...patch })}
        />
      );
  }
}
