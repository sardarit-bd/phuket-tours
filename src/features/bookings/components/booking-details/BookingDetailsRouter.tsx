"use client";

import * as React from "react";
import { resolveStrictBookingPackageType } from "@/features/staff/components/bookings/booking-editor/mappers";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { BookingDetailsRecord } from "./types";
import { GeneralTourBookingDetails } from "./packages/GeneralTourBookingDetails";
import { AquaThrillBookingDetails } from "./packages/AquaThrillBookingDetails";
import { JetSkiBookingDetails } from "./packages/JetSkiBookingDetails";
import { AtvBookingDetails } from "./packages/AtvBookingDetails";
import { BuggyBookingDetails } from "./packages/BuggyBookingDetails";
import { SireyElephantsBookingDetails } from "./packages/SireyElephantsBookingDetails";
import { CatamaranBookingDetails } from "./packages/CatamaranBookingDetails";

export interface BookingDetailsRouterProps {
  booking: BookingDetailsRecord;
  /** Optional enriched service metadata when list projection omits full service metadata */
  serviceMetadataOverride?: Record<string, unknown> | null;
}

/**
 * Exhaustive package-type router for Admin & Staff Booking Details.
 * Resolves the authoritative package type strictly from service/booking metadata
 * and renders ONLY that package type's dedicated Details component.
 * Unrecognized package types render a safe fallback without leaking another type's fields.
 */
export function BookingDetailsRouter({
  booking,
  serviceMetadataOverride,
}: BookingDetailsRouterProps) {
  const effectiveBooking: BookingDetailsRecord = serviceMetadataOverride
    ? {
        ...booking,
        service: {
          ...booking.service,
          metadata: serviceMetadataOverride,
        },
      }
    : booking;

  const packageType = resolveStrictBookingPackageType(effectiveBooking);

  switch (packageType) {
    case "TOUR_PACKAGE":
      return <GeneralTourBookingDetails booking={effectiveBooking} />;
    case "AQUATHRILL":
      return <AquaThrillBookingDetails booking={effectiveBooking} />;
    case "JETSKI":
      return <JetSkiBookingDetails booking={effectiveBooking} />;
    case "ATV":
      return <AtvBookingDetails booking={effectiveBooking} />;
    case "BUGGY":
      return <BuggyBookingDetails booking={effectiveBooking} />;
    case "SIREY_ELEPHANTS":
      return <SireyElephantsBookingDetails booking={effectiveBooking} />;
    case "CATAMARAN":
      return <CatamaranBookingDetails booking={effectiveBooking} />;
    case "UNKNOWN": {
      const transferSnap = extractBookingTransferSnapshot(effectiveBooking.metadata);
      const lastTransferAmend = extractLastTransferAmendment(effectiveBooking.metadata);
      return (
        <div data-testid="unsupported-package-details" className="space-y-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            Package type metadata is unrecognized or incomplete. Displaying safe booking summary
            without package-specific assumptions.
          </div>
          {transferSnap && (
            <TransferSnapshotCard
              snapshot={transferSnap}
              lastAmendment={lastTransferAmend}
              compact
            />
          )}
        </div>
      );
    }
  }
}
