"use client";

import * as React from "react";
import { TourPackageSnapshotCard } from "@/features/bookings/components/tour-package-snapshot-card";
import type { TourPackagePricingSnapshot } from "@/features/tours/utils/tour-package-pricing";
import {
  TransferSnapshotCard,
  extractBookingTransferSnapshot,
  extractLastTransferAmendment,
} from "@/components/TransferSnapshotCard";
import type { PackageBookingDetailsProps } from "../types";

export function GeneralTourBookingDetails({ booking }: PackageBookingDetailsProps) {
  const meta = (booking.metadata || {}) as Record<string, unknown>;
  const tourSnapshot = meta.tourPackageSnapshot as TourPackagePricingSnapshot | undefined;
  const transferSnap = extractBookingTransferSnapshot(meta);
  const lastTransferAmend = extractLastTransferAmendment(meta);

  return (
    <div data-testid="general-tour-booking-details" className="space-y-3">
      {tourSnapshot && (
        <TourPackageSnapshotCard
          snapshot={tourSnapshot}
          fallbackPackageName={booking.service?.name ?? undefined}
        />
      )}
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
