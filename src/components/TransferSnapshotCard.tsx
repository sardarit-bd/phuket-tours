"use client";

import * as React from "react";
import { MapPin, Navigation, Clock, Car } from "lucide-react";

export interface TransferMeetingPointSnapshot {
  name?: string | null;
  address?: string | null;
  googleMapsUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface BookingTransferSnapshotData {
  transferMode?: "STANDARD_PICKUP" | "PRIVATE_TRANSFER" | "NO_TRANSFER" | string | null;
  pickupZoneId?: string | null;
  pickupZoneName?: string | null;
  pickupTime?: string | null;
  departureSession?: string | null;
  appliedTransferPrice?: number | null;
  currency?: string | null;
  meetingPoint?: TransferMeetingPointSnapshot | null;
}

export interface TransferAmendmentRecord {
  amendedAt?: string | null;
  amendedByRole?: string | null;
  previous?: BookingTransferSnapshotData | null;
  updated?: BookingTransferSnapshotData | null;
  previousTotal?: number | null;
  updatedTotal?: number | null;
}

export function extractBookingTransferSnapshot(
  metadata: unknown
): BookingTransferSnapshotData | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const raw = (metadata as Record<string, unknown>).transferSnapshot;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  return raw as BookingTransferSnapshotData;
}

export function extractLastTransferAmendment(
  metadata: unknown
): TransferAmendmentRecord | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const raw = (metadata as Record<string, unknown>).lastTransferAmendment;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  return raw as TransferAmendmentRecord;
}

/**
 * Authoritative check for persisted NO_TRANSFER bookings.
 * Strictly reads booking.metadata.transferSnapshot.transferMode === "NO_TRANSFER"
 * and never infers from missing pickup location or zero transfer price.
 */
export function isNoTransferBooking(metadata: unknown): boolean {
  const snap = extractBookingTransferSnapshot(metadata);
  return snap?.transferMode === "NO_TRANSFER";
}

export function NoTransferRequiredBadge({
  className = "",
  "data-testid": testId,
}: {
  className?: string;
  "data-testid"?: string;
}) {
  return (
    <span
      data-testid={testId}
      className={`inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 whitespace-nowrap shrink-0 ${className}`.trim()}
    >
      <Navigation className="h-2.5 w-2.5 shrink-0 text-amber-700" aria-hidden="true" />
      <span>No Transfer Required</span>
    </span>
  );
}

function summarizeTransferMode(snap: BookingTransferSnapshotData | null | undefined): string {
  if (!snap) return "None";
  if (snap.transferMode === "NO_TRANSFER") return "No Transfer Required";
  const label =
    snap.transferMode === "PRIVATE_TRANSFER" ? "Private Transfer" : "Hotel Pickup";
  const area = snap.pickupZoneName ? ` — ${snap.pickupZoneName}` : "";
  const time = snap.pickupTime ? ` (${snap.pickupTime})` : "";
  const price =
    Number(snap.appliedTransferPrice ?? 0) > 0
      ? ` · ${snap.currency || "THB"} ${Number(snap.appliedTransferPrice).toLocaleString()}`
      : " · Free";
  return `${label}${area}${time}${price}`;
}

export function TransferSnapshotCard({
  snapshot,
  lastAmendment,
  compact = false,
}: {
  snapshot: BookingTransferSnapshotData;
  lastAmendment?: TransferAmendmentRecord | null;
  compact?: boolean;
}) {
  const mode = snapshot.transferMode;
  const currency = snapshot.currency || "THB";
  const appliedPrice = Number(snapshot.appliedTransferPrice ?? 0);

  if (mode === "NO_TRANSFER") {
    return (
      <div
        data-testid="transfer-snapshot-no-transfer"
        className={`rounded-xl border border-amber-200 bg-amber-50/70 ${
          compact ? "p-3" : "p-4"
        } space-y-2 text-xs text-[#18282A]`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-amber-900">
            <Navigation className="h-3.5 w-3.5 shrink-0 text-amber-700" />
            <span>No Transfer Required — Customer arranging own transportation</span>
          </span>
          <span className="rounded-full border border-amber-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            Transfer: {currency} 0
          </span>
        </div>

        {lastAmendment && (
          <div
            data-testid="transfer-amendment-summary"
            className="border-t border-[#D7EAEE] pt-2 text-[11px] text-[#526069] space-y-0.5"
          >
            <p className="font-semibold text-[#176779]">Updated Post-Booking</p>
            <p>
              <span className="font-medium">Previous:</span>{" "}
              {summarizeTransferMode(lastAmendment.previous)}
            </p>
            <p>
              <span className="font-medium">Updated:</span>{" "}
              {summarizeTransferMode(lastAmendment.updated)}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid="transfer-snapshot-pickup"
      className={`rounded-xl border border-[#E5EAED] bg-[#F8FAFB] ${
        compact ? "p-3" : "p-4"
      } space-y-1.5 text-xs text-[#18282A]`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#18282A]">
          <Car className="h-3.5 w-3.5 text-[#176779]" />
          <span>
            {mode === "PRIVATE_TRANSFER" ? "Private Transfer" : "Hotel Pickup Transfer"}
          </span>
        </span>
        <span className="font-semibold text-[#176779]">
          {appliedPrice > 0
            ? `${currency} ${appliedPrice.toLocaleString()}`
            : "Free"}
        </span>
      </div>
      {snapshot.pickupZoneName && (
        <p className="flex items-center gap-1.5 text-[#526069]">
          <MapPin className="h-3.5 w-3.5 text-[#176779] shrink-0" />
          <span>Area: <strong className="text-[#18282A]">{snapshot.pickupZoneName}</strong></span>
        </p>
      )}
      {snapshot.pickupTime && (
        <p className="flex items-center gap-1.5 text-[#526069]">
          <Clock className="h-3.5 w-3.5 text-[#176779] shrink-0" />
          <span>Scheduled Pickup: <strong className="text-[#18282A]">{snapshot.pickupTime}</strong></span>
        </p>
      )}
      {lastAmendment && (
        <div
          data-testid="transfer-amendment-summary"
          className="border-t border-[#E5EAED] pt-2 mt-1 text-[11px] text-[#526069] space-y-0.5"
        >
          <p className="font-semibold text-[#176779]">Transfer Updated Post-Booking</p>
          <p>
            <span className="font-medium">Original:</span>{" "}
            {summarizeTransferMode(lastAmendment.previous)}
          </p>
          <p>
            <span className="font-medium">Updated:</span>{" "}
            {summarizeTransferMode(lastAmendment.updated)}
          </p>
        </div>
      )}
    </div>
  );
}
