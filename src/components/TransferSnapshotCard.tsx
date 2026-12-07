"use client";

import * as React from "react";
import { MapPin, Navigation, ExternalLink, Clock, Car } from "lucide-react";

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

function summarizeTransferMode(snap: BookingTransferSnapshotData | null | undefined): string {
  if (!snap) return "None";
  if (snap.transferMode === "NO_TRANSFER") return "No Transfer Needed";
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
    const mp = snapshot.meetingPoint;
    const hasCoords = mp?.latitude != null && mp?.longitude != null;
    const safeUrl =
      mp?.googleMapsUrl && /^https?:\/\//i.test(mp.googleMapsUrl.trim())
        ? mp.googleMapsUrl.trim()
        : null;

    return (
      <div
        data-testid="transfer-snapshot-no-transfer"
        className={`rounded-xl border border-[#176779]/25 bg-[#F4FBFC] ${
          compact ? "p-3" : "p-4"
        } space-y-2 text-xs text-[#18282A]`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#176779]">
            <Navigation className="h-3.5 w-3.5" />
            <span>No Transfer Needed (Own Transportation)</span>
          </span>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
            Transfer: {currency} 0
          </span>
        </div>

        {mp && (
          <div className="space-y-1.5 border-t border-[#D7EAEE] pt-2">
            {mp.name && (
              <p>
                <span className="font-semibold text-[#526069]">Meeting Point: </span>
                <span className="font-semibold text-[#18282A]">{mp.name}</span>
              </p>
            )}
            {mp.address && (
              <p>
                <span className="font-semibold text-[#526069]">Address: </span>
                <span>{mp.address}</span>
              </p>
            )}
            {hasCoords && (
              <p className="font-mono text-[11px] text-[#526069]">
                GPS: {mp.latitude}, {mp.longitude}
              </p>
            )}
            {safeUrl && (
              <div className="pt-1">
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="meeting-point-maps-link"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#176779] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#125261]"
                >
                  <ExternalLink className="h-3 w-3" />
                  <span>Open Meeting Point in Google Maps</span>
                </a>
              </div>
            )}
          </div>
        )}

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
