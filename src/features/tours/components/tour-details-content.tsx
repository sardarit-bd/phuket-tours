"use client";

import * as React from "react";
import { RichTextContent } from "@/components/RichTextContent";
import { Compass, Calendar, Clock, MapPin, Car, ShieldCheck, Check } from "lucide-react";
import type { Tour, TourItineraryItem, TourTimeSlotItem, TourPickupZoneItem } from "@/features/tours/types/tour";
import { formatPrice } from "@/lib/utils";
import {
  formatDepartureTime,
  formatSessionName,
  convertPhuketTimeToUtc,
} from "@/features/tours/utils/format-session-time";

/**
 * Tour Details tab:
 *  - Departure Sessions & Pier Arrival Cutoffs (structured tour.timeSlots)
 *  - Hotel Pickup Zones & Transfer Charges (structured tour.pickupZones)
 *  - Itinerary timeline (tour.itinerary)
 *  - Availability & General Schedule (tour.scheduleDetails)
 * Sections are hidden when no corresponding data exists.
 */
export function TourDetailsTabsContent({ tour }: { tour: Tour }) {
  const hasTimeSlots = tour.timeSlots && tour.timeSlots.length > 0;
  const hasPickupZones = tour.pickupZones && tour.pickupZones.length > 0;
  const atvPickupSchedule = (
    tour.metadata as {
      atvPickupSchedule?: {
        sessions?: Array<{
          area: string;
          firstPickup?: string;
          secondPickup?: string;
          thirdPickup?: string;
        }>;
        transferGroups?: Array<{
          id?: string;
          label?: string;
          areas?: string[];
          chargeLabel?: string;
        }>;
      };
      buggyPickupSchedule?: {
        sessions?: Array<{
          area: string;
          firstPickup?: string;
          secondPickup?: string;
          thirdPickup?: string;
        }>;
        transferGroups?: Array<{
          id?: string;
          label?: string;
          areas?: string[];
          chargeLabel?: string;
        }>;
      };
      showGlobalTime?: boolean;
    } | null | undefined
  )?.atvPickupSchedule ||
  (
    tour.metadata as {
      buggyPickupSchedule?: {
        sessions?: Array<{
          area: string;
          firstPickup?: string;
          secondPickup?: string;
          thirdPickup?: string;
        }>;
        transferGroups?: Array<{
          id?: string;
          label?: string;
          areas?: string[];
          chargeLabel?: string;
        }>;
      };
    } | null | undefined
  )?.buggyPickupSchedule;
  const hasAtvPickup = Boolean(
    atvPickupSchedule &&
      ((atvPickupSchedule.sessions && atvPickupSchedule.sessions.length > 0) ||
        (atvPickupSchedule.transferGroups && atvPickupSchedule.transferGroups.length > 0))
  );
  const hasSchedule = tour.scheduleDetails;

  if (!hasTimeSlots && !hasPickupZones && !hasAtvPickup && !hasSchedule) {
    return null;
  }

  return (
    <div className="space-y-10">
      {/* 1. Departure Sessions & Pier Deadlines */}
      {hasTimeSlots && <DepartureSessionsSection timeSlots={tour.timeSlots!} />}

      {/* 2. Hotel Pickup Zones & Transfer Schedules */}
      {hasPickupZones && (
        <PickupZonesSection
          pickupZones={tour.pickupZones!}
          currency={tour.price.currency || "THB"}
          showGlobalTime={Boolean(
            (tour.metadata as { showGlobalTime?: boolean } | null | undefined)?.showGlobalTime
          )}
          transferSettings={
            (tour.metadata as {
              transferSettings?: {
                allowNoTransferNeeded?: boolean;
                meetingPoint?: {
                  name?: string;
                  address?: string;
                  googleMapsUrl?: string;
                  latitude?: number | null;
                  longitude?: number | null;
                } | null;
              };
            } | null | undefined)?.transferSettings
          }
        />
      )}

      {/* 2a. ATV Duration & Route Options */}
      {(() => {
        const atvDurations = (
          (
            tour.metadata as {
              atvPricingConfig?: {
                durationOptions?: Array<{
                  id: string;
                  durationValue: number;
                  durationUnit: "MINUTES" | "HOURS";
                  label?: string;
                  driverPrice: number;
                  passengerPrice: number;
                  routeDescription?: string;
                  isActive: boolean;
                }>;
              };
            } | null | undefined
          )?.atvPricingConfig?.durationOptions || []
        ).filter((o) => o.isActive);
        if (atvDurations.length === 0) return null;
        const currency = tour.price.currency || "THB";
        return (
          <section data-testid="atv-duration-options-section" className="space-y-3">
            <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
              <Clock className="h-4 w-4 text-[#176779]" />
              Choose your ATV duration
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {atvDurations.map((opt) => {
                const label =
                  opt.label ||
                  `${opt.durationValue} ${
                    opt.durationUnit === "MINUTES" ? "Minutes" : "Hours"
                  }`;
                return (
                  <a
                    key={opt.id}
                    href={`/checkout?tourId=${encodeURIComponent(tour.id)}&durationOptionId=${encodeURIComponent(opt.id)}`}
                    data-testid={`tour-details-atv-duration-${opt.id}`}
                    className="block rounded-xl border border-[#E5EAED] bg-white p-4 space-y-1.5 transition-all hover:border-[#176779] hover:shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#18282A]">{label}</span>
                      <span className="text-[11px] font-semibold text-[#176779]">Select →</span>
                    </div>
                    <div className="text-xs text-[#484848]">
                      Driver:{" "}
                      <strong className="text-[#176779]">
                        {formatPrice(opt.driverPrice, currency)}
                      </strong>{" "}
                      • Passenger:{" "}
                      <strong className="text-[#176779]">
                        {formatPrice(opt.passengerPrice, currency)}
                      </strong>
                    </div>
                    {opt.routeDescription && (
                      <div className="text-xs text-[#74818A]">{opt.routeDescription}</div>
                    )}
                  </a>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* 2b. ATV / Buggy Pickup Schedule by Area & Transfer Tiers */}
      {hasAtvPickup && atvPickupSchedule && (
        <section data-testid="atv-pickup-schedule-section" className="space-y-6">
          {atvPickupSchedule.sessions && atvPickupSchedule.sessions.length > 0 && (
            <div className="space-y-3">
              <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
                <Clock className="h-4 w-4 text-[#176779]" />
                Pickup Schedule by Area
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {atvPickupSchedule.sessions.map((session, idx) => {
                  const times = [
                    { label: "First Pickup", val: session.firstPickup },
                    { label: "Second Pickup", val: session.secondPickup },
                    { label: "Third Pickup", val: session.thirdPickup },
                  ].filter((t) => Boolean(t.val?.trim()));
                  const showGlobalTime = Boolean(
                    (tour.metadata as { showGlobalTime?: boolean } | null | undefined)
                      ?.showGlobalTime
                  );
                  return (
                    <div
                      key={`${session.area}-${idx}`}
                      className="rounded-xl border border-[#E5EAED] bg-white p-4 space-y-2"
                    >
                      <div className="text-sm font-bold text-[#18282A]">{session.area}</div>
                      <div className="space-y-1.5 text-xs text-[#5C6C6E]">
                        {times.map((t) => {
                          const formatted = formatDepartureTime(t.val);
                          const dual = showGlobalTime ? convertPhuketTimeToUtc(t.val) : null;
                          return (
                            <div key={t.label}>
                              <span className="text-[#74818A]">{t.label}: </span>
                              <span className="font-semibold tabular-nums text-[#18282A]">
                                {dual?.phuketTime || formatted}
                              </span>
                              {dual && (
                                <div className="text-[11px] text-[#74818A]">
                                  Global Time (UTC): {dual.utcTime}
                                  {dual.isPreviousDay ? " (prev day)" : ""}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {atvPickupSchedule.transferGroups && atvPickupSchedule.transferGroups.length > 0 && (
            <div className="space-y-3">
              <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
                <Car className="h-4 w-4 text-[#176779]" />
                Transfer Information
              </h2>
              <div className="space-y-2">
                {atvPickupSchedule.transferGroups.map((group, idx) => (
                  <div
                    key={group.id || idx}
                    className="rounded-xl border border-[#E5EAED] bg-white p-3.5 text-xs flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <span className="font-bold text-[#18282A]">
                        {group.chargeLabel || group.label}
                      </span>
                      {group.areas && group.areas.length > 0 && (
                        <span className="text-[#5C6C6E]"> — {group.areas.join(", ")}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-[#74818A]">
                Additional transfer charges are payable on the day of the tour. Please confirm your
                applicable transfer fee before booking.
              </p>
            </div>
          )}
        </section>
      )}

      {/* 3. Availability & General Operating Schedule */}
      {hasSchedule && <AvailabilitySchedule tour={tour} />}
    </div>
  );
}

/**
 * Dedicated Tour Itinerary tab:
 * Renders rich-text itineraryContent when present, or falls back to legacy
 * structured itinerary timeline. Never displays both simultaneously.
 */
export function TourItinerarySection({ tour }: { tour: Tour }) {
  const hasRichItinerary = Boolean(
    tour.itineraryContent &&
      tour.itineraryContent.replace(/<[^>]*>/g, "").trim().length > 0
  );
  const hasLegacyItinerary = Boolean(tour.itinerary && tour.itinerary.length > 0);

  if (hasRichItinerary) {
    return (
      <section className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Compass className="h-5 w-5 text-[#176779]" />
          <h3 className="font-outfit text-lg font-bold text-[#18282A]">
            Tour itinerary
          </h3>
        </div>
        <RichTextContent
          content={tour.itineraryContent}
          data-testid="rich-text-itinerary"
          className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6"
        />
      </section>
    );
  }

  if (hasLegacyItinerary) {
    return <ItineraryTimeline itinerary={tour.itinerary!} />;
  }

  return null;
}

// ── Itinerary ──────────────────────────────────────────────────────────────

function ItineraryTimeline({
  itinerary,
}: {
  itinerary: TourItineraryItem[];
}) {
  // Group by day, preserving chronological order within each day.
  const days = new Map<number, TourItineraryItem[]>();
  for (const item of itinerary) {
    const day = item.day ?? 1;
    const list = days.get(day) || [];
    list.push(item);
    days.set(day, list);
  }
  const sortedDays = [...days.entries()].sort((a, b) => a[0] - b[0]);

  return (
    <section>
      <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
        <Compass className="h-4 w-4 text-[#176779]" />
        Tour itinerary
      </h2>
      <div className="mt-5 space-y-6">
        {sortedDays.map(([day, items]) => (
          <div key={day}>
            <div className="mb-3 flex items-center gap-2">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-white">
                {day}
              </span>
              <span className="text-sm font-semibold text-[#18282A]">
                Day {day}
              </span>
            </div>
            <ol className="ml-3 space-y-4 border-l-2 border-[#E5EAED] pl-5">
              {items.map((item, idx) => (
                <li key={idx} className="relative">
                  {/* Timeline dot */}
                  <span className="absolute -left-[27px] top-1 h-2 w-2 rounded-full bg-[#2B9BA8] ring-4 ring-white" />
                  {item.time && (
                    <p className="text-[11px] font-semibold text-[#176779]">
                      {item.time}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-[#18282A]">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-[#74818A]">
                      {item.description}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Availability & Departure Schedule ────────────────────────────────────

function AvailabilitySchedule({ tour }: { tour: Tour }) {
  const schedule = tour.scheduleDetails!;
  const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ];

  const operatingDaysLabel = schedule.isDaily
    ? "Daily"
    : schedule.daysOfWeek
      ? schedule.daysOfWeek.map((d) => dayNames[d]).filter(Boolean).join(", ")
      : undefined;

  const rows: { label: string; value?: string }[] = [];
  if (operatingDaysLabel) {
    rows.push({ label: "Operating days", value: operatingDaysLabel });
  }
  if (schedule.operatingHours) {
    rows.push({ label: "Operating hours", value: schedule.operatingHours });
  }
  if (schedule.timeSlots && schedule.timeSlots.length > 0) {
    rows.push({ label: "Departure times", value: schedule.timeSlots.join("  ·  ") });
  }
  if (tour.groupSize) {
    rows.push({ label: "Guest capacity", value: `Up to ${tour.groupSize} guests` });
  }

  if (rows.length === 0) return null;

  return (
    <section>
      <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
        <Calendar className="h-4 w-4 text-[#176779]" />
        Availability &amp; departure schedule
      </h2>
      <dl className="mt-4 overflow-hidden rounded-2xl border border-[#E5EAED] bg-white">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className={
              "flex items-center justify-between gap-4 px-4 py-3 " +
              (idx > 0 ? "border-t border-[#EEF2F3]" : "")
            }
          >
            <dt className="text-xs font-semibold text-[#74818A]">{row.label}</dt>
            <dd className="text-right text-sm font-semibold text-[#18282A]">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

// ── Departure Sessions Section ──────────────────────────────────────────

function DepartureSessionsSection({ timeSlots }: { timeSlots: TourTimeSlotItem[] }) {
  return (
    <section data-testid="departure-sessions-section">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
          <Clock className="h-4 w-4 text-[#176779]" />
          Departure Sessions &amp; Pier Deadlines
        </h2>
        <span className="text-xs font-semibold text-[#176779] bg-[#E8F8F5] px-2.5 py-1 rounded-full">
          Daily Departures
        </span>
      </div>
      <p className="mt-1.5 text-xs text-[#74818A]">
        Please verify the departure time and marina check-in arrival deadline for your chosen session.
      </p>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
        {timeSlots.map((slot) => {
          const sessionName = formatSessionName(slot.name);
          const displayTime = formatDepartureTime(slot.departureTime);
          const isAfternoon =
            sessionName.toLowerCase().includes("afternoon") || slot.departureTime >= "12:00";
          const arrivalCutoff = isAfternoon ? "12:30 PM" : "08:30 AM";

          return (
            <div
              key={slot.id}
              className="rounded-2xl border border-[#E5EAED] bg-white p-4.5 shadow-2xs"
              data-testid={`session-${slot.id}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-outfit text-sm font-bold text-[#18282A]">{sessionName}</h3>
                <span className="font-mono text-xs font-bold text-[#176779] bg-[#EBF7F5] px-2.5 py-1 rounded-md border border-[#CDEAE5]">
                  {displayTime}
                </span>
              </div>

              <div className="mt-3.5 space-y-2 border-t border-[#EEF2F3] pt-3 text-xs text-[#5C6C6E]">
                <div className="flex items-center justify-between">
                  <span className="text-[#74818A]">Departure Time:</span>
                  <span className="font-bold text-[#18282A] font-mono">{displayTime}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#74818A]">Pier Arrival Deadline:</span>
                  <span className="font-bold text-amber-800 font-mono">{arrivalCutoff}</span>
                </div>
                {slot.capacity && (
                  <div className="flex items-center justify-between">
                    <span className="text-[#74818A]">Session Capacity:</span>
                    <span className="font-semibold text-[#18282A]">Max {slot.capacity} Guests</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

// ── Pickup Zones & Hotel Transfer Section ────────────────────────────────

function PickupZonesSection({
  pickupZones,
  currency,
  showGlobalTime = false,
  transferSettings,
}: {
  pickupZones: TourPickupZoneItem[];
  currency: string;
  showGlobalTime?: boolean;
  transferSettings?: {
    allowNoTransferNeeded?: boolean;
    meetingPoint?: {
      name?: string;
      address?: string;
      googleMapsUrl?: string;
      latitude?: number | null;
      longitude?: number | null;
    } | null;
  };
}) {
  const freeZones = pickupZones.filter(
    (z) => z.transferType !== "PRIVATE" && z.surchargeAmount === 0
  );
  const paidZones = pickupZones.filter(
    (z) => z.transferType !== "PRIVATE" && z.surchargeAmount > 0
  );
  const privateOnlyZones = pickupZones.filter((z) => z.transferType === "PRIVATE");
  const privateTransferZones = pickupZones.filter(
    (z) =>
      z.hasPrivateTransfer &&
      z.privateTransferCharge !== null &&
      z.privateTransferCharge !== undefined &&
      Number(z.privateTransferCharge) > 0
  );
  const lowestPrivateCharge =
    privateTransferZones.length > 0
      ? Math.min(...privateTransferZones.map((z) => Number(z.privateTransferCharge)))
      : null;

  const renderZonePickupTimes = (zone: TourPickupZoneItem) => {
    const morning = formatDepartureTime(zone.morningPickupTime);
    const afternoon = formatDepartureTime(zone.afternoonPickupTime);
    if (!morning && !afternoon) return null;

    if (!showGlobalTime) {
      return (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#EEF2F3] pt-2 text-xs text-[#5C6C6E]">
          {morning && (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-[#74818A]">Morning:</span>
              <span className="font-semibold tabular-nums text-[#18282A]">{morning}</span>
            </span>
          )}
          {afternoon && (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-[#74818A]">Afternoon:</span>
              <span className="font-semibold tabular-nums text-[#18282A]">{afternoon}</span>
            </span>
          )}
        </div>
      );
    }

    const morningDual = convertPhuketTimeToUtc(zone.morningPickupTime);
    const afternoonDual = convertPhuketTimeToUtc(zone.afternoonPickupTime);

    return (
      <div className="mt-2.5 grid grid-cols-1 gap-2 border-t border-[#EEF2F3] pt-2 text-xs text-[#5C6C6E] sm:grid-cols-2">
        {morning && (
          <div className="space-y-0.5">
            <div className="font-semibold text-[#18282A]">Morning</div>
            <div>
              <span className="text-[#74818A]">Phuket Time: </span>
              <span className="font-semibold tabular-nums text-[#18282A]">
                {morningDual?.phuketTime || morning}
              </span>
            </div>
            {morningDual && (
              <div className="text-[11px] text-[#74818A]">
                Global Time (UTC):{" "}
                <span className="font-medium tabular-nums text-[#484848]">
                  {morningDual.utcTime}
                  {morningDual.isPreviousDay ? " (prev day)" : ""}
                </span>
              </div>
            )}
          </div>
        )}
        {afternoon && (
          <div className="space-y-0.5">
            <div className="font-semibold text-[#18282A]">Afternoon</div>
            <div>
              <span className="text-[#74818A]">Phuket Time: </span>
              <span className="font-semibold tabular-nums text-[#18282A]">
                {afternoonDual?.phuketTime || afternoon}
              </span>
            </div>
            {afternoonDual && (
              <div className="text-[11px] text-[#74818A]">
                Global Time (UTC):{" "}
                <span className="font-medium tabular-nums text-[#484848]">
                  {afternoonDual.utcTime}
                  {afternoonDual.isPreviousDay ? " (prev day)" : ""}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <section data-testid="pickup-zones-section" className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
            <MapPin className="h-4 w-4 text-[#176779]" />
            Hotel Pickup Zones &amp; Transfer Charges
          </h2>
          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            Hotel Transfers
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[#74818A]">
          Review complimentary pickup areas, standard van transfer rates, and optional private car upgrades.
        </p>
      </div>

      {/* Free Included Transfer Zones */}
      {freeZones.length > 0 && (
        <div
          data-testid="pickup-free-zones"
          className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 font-outfit text-sm font-bold text-emerald-900">
              <Check className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Complimentary / Free Transfer Areas</span>
            </h3>
            <span className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 shrink-0">
              Complimentary
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {freeZones.map((zone) => (
              <div
                key={zone.id}
                className="flex flex-col justify-between rounded-xl border border-emerald-100 bg-white p-3.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold leading-snug text-[#18282A]">
                    {zone.zoneName}
                  </span>
                  <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    Free
                  </span>
                </div>
                {renderZonePickupTimes(zone)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Private-Only Transfer Zones */}
      {privateOnlyZones.length > 0 && (
        <div
          data-testid="pickup-private-only-zones"
          className="rounded-2xl border border-[#176779]/25 bg-[#F4FBFC] p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">
              Private Transfer Areas
            </h3>
            <span className="rounded-full bg-[#176779] px-2.5 py-0.5 text-[11px] font-semibold text-white shrink-0">
              Private Transfer
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {privateOnlyZones.map((zone) => (
              <div
                key={zone.id}
                className="flex flex-col justify-between rounded-xl border border-[#D7EAEE] bg-white p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold leading-snug text-[#18282A]">
                    {zone.zoneName}
                  </span>
                  <span className="shrink-0 text-xs font-bold tabular-nums text-[#176779]">
                    {formatPrice(Number(zone.privateTransferCharge ?? 0), zone.currency || currency)}
                  </span>
                </div>
                {renderZonePickupTimes(zone)}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Transfer Needed Info */}
      {transferSettings?.allowNoTransferNeeded && (
        <div
          data-testid="tour-details-no-transfer-info"
          className="rounded-2xl border border-[#176779]/25 bg-[#F4FBFC] p-4 sm:p-5 text-xs text-[#18282A]"
        >
          <p className="font-outfit text-sm font-bold text-[#176779]">
            No Transfer Needed Available
          </p>
          <p className="mt-1 text-[#526069]">
            Guests who prefer to arrange their own transportation can select &ldquo;No Transfer Needed&rdquo; during checkout with no transfer surcharge.
          </p>
        </div>
      )}

      {/* Standard Surcharge Transfer Zones */}
      {paidZones.length > 0 && (
        <div
          data-testid="pickup-paid-zones"
          className="rounded-2xl border border-[#E5EAED] bg-white p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-outfit text-sm font-bold text-[#18282A]">
              Standard Transfer Surcharge Areas
            </h3>
            <span className="rounded-full border border-[#E5EAED] bg-[#F8FAFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#176779] shrink-0">
              Shared Transfer
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {paidZones.map((zone) => {
              const chargeLabel =
                zone.surchargeUnit === "PER_PERSON"
                  ? `${formatPrice(zone.surchargeAmount, zone.currency || currency)} / Person`
                  : `${formatPrice(zone.surchargeAmount, zone.currency || currency)} / Van`;

              return (
                <div
                  key={zone.id}
                  className="flex flex-col justify-between rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-sm font-semibold leading-snug text-[#18282A]">
                      {zone.zoneName}
                    </span>
                    <span className="shrink-0 text-xs font-bold tabular-nums text-[#176779]">
                      {chargeLabel}
                    </span>
                  </div>
                  {renderZonePickupTimes(zone)}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Private Transfer Option */}
      {privateTransferZones.length > 0 && lowestPrivateCharge !== null && (
        <div
          data-testid="pickup-private-transfer"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/40 p-4 sm:flex-row sm:items-center sm:p-5"
        >
          <div className="flex items-start gap-3">
            <div className="shrink-0 rounded-xl border border-sky-200 bg-white p-2">
              <Car className="h-4 w-4 text-[#176779]" />
            </div>
            <div>
              <span className="block font-outfit text-sm font-bold text-[#18282A]">
                Private Car / Van Transfer Available
              </span>
              <p className="mt-0.5 text-xs leading-relaxed text-[#74818A]">
                Upgrade to an exclusive private vehicle from your hotel lobby directly to the pier. Selectable during checkout.
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-bold tabular-nums text-[#176779] shadow-2xs">
            From {formatPrice(lowestPrivateCharge, currency)} / Vehicle
          </span>
        </div>
      )}
    </section>
  );
}
