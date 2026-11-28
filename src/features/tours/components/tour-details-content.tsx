"use client";

import * as React from "react";
import { Compass, Calendar, Clock, MapPin, Car, ShieldCheck, Check } from "lucide-react";
import type { Tour, TourItineraryItem, TourTimeSlotItem, TourPickupZoneItem } from "@/features/tours/types/tour";
import { formatPrice } from "@/lib/utils";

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
  const hasRichItinerary = Boolean(
    tour.itineraryContent && tour.itineraryContent.replace(/<[^>]*>/g, "").trim().length > 0
  );
  const hasLegacyItinerary = Boolean(tour.itinerary && tour.itinerary.length > 0);
  const hasItinerary = hasRichItinerary || hasLegacyItinerary;
  const hasSchedule = tour.scheduleDetails;

  if (!hasTimeSlots && !hasPickupZones && !hasItinerary && !hasSchedule) {
    return (
      <p className="text-sm text-[#74818A]">
        Itinerary and schedule details for this tour will be shown here.
      </p>
    );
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
        />
      )}

      {/* 3. Itinerary (Rich Text takes precedence; falls back to legacy timeline — never both) */}
      {hasRichItinerary ? (
        <section className="space-y-4">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 text-[#176779]" />
            <h3 className="font-outfit text-lg font-bold text-[#18282A]">
              Tour itinerary
            </h3>
          </div>
          <div
            data-testid="rich-text-itinerary"
            className="rounded-2xl border border-[#E5EAED] bg-white p-5 sm:p-6 text-sm leading-relaxed text-[#334155] [&_h2]:font-outfit [&_h2]:text-base [&_h2]:font-bold [&_h2]:text-[#18282A] [&_h2]:mt-4 [&_h2]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[#18282A] [&_h3]:mt-3 [&_h3]:mb-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1 [&_a]:text-[#176779] [&_a]:underline"
            dangerouslySetInnerHTML={{ __html: tour.itineraryContent! }}
          />
        </section>
      ) : hasLegacyItinerary ? (
        <ItineraryTimeline itinerary={tour.itinerary!} />
      ) : null}

      {/* 4. Availability & General Operating Schedule */}
      {hasSchedule && <AvailabilitySchedule tour={tour} />}
    </div>
  );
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
          const isAfternoon =
            slot.name.toLowerCase().includes("afternoon") || slot.departureTime >= "12:00";
          const arrivalCutoff = isAfternoon ? "12:30 PM" : "08:30 AM";

          return (
            <div
              key={slot.id}
              className="rounded-2xl border border-[#E5EAED] bg-white p-4.5 shadow-2xs"
              data-testid={`session-${slot.id}`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-outfit text-sm font-bold text-[#18282A]">{slot.name}</h3>
                <span className="font-mono text-xs font-bold text-[#176779] bg-[#EBF7F5] px-2.5 py-1 rounded-md border border-[#CDEAE5]">
                  {slot.departureTime}
                </span>
              </div>

              <div className="mt-3.5 space-y-2 border-t border-[#EEF2F3] pt-3 text-xs text-[#5C6C6E]">
                <div className="flex items-center justify-between">
                  <span className="text-[#74818A]">Departure Time:</span>
                  <span className="font-bold text-[#18282A] font-mono">{slot.departureTime}</span>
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
}: {
  pickupZones: TourPickupZoneItem[];
  currency: string;
}) {
  const freeZones = pickupZones.filter((z) => z.surchargeAmount === 0);
  const paidZones = pickupZones.filter((z) => z.surchargeAmount > 0);
  const privateTransferZones = pickupZones.filter(
    (z) => z.hasPrivateTransfer && z.privateTransferCharge !== null && z.privateTransferCharge !== undefined
  );

  return (
    <section data-testid="pickup-zones-section" className="space-y-6">
      <div>
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-outfit text-lg font-bold text-[#18282A]">
            <MapPin className="h-4 w-4 text-[#176779]" />
            Hotel Pickup Zones &amp; Transfer Charges
          </h2>
          <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
            Hotel Transfers
          </span>
        </div>
        <p className="mt-1.5 text-xs text-[#74818A]">
          Review complimentary pickup areas, standard van transfer rates, and optional private car upgrades.
        </p>
      </div>

      {/* Free Included Transfer Zones */}
      {freeZones.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>Complimentary / Free Transfer Areas</span>
            </h3>
            <span className="text-[11px] font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-full border border-emerald-200">
              FREE
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {freeZones.map((zone) => (
              <div
                key={zone.id}
                className="rounded-xl border border-emerald-100 bg-white p-3 text-xs shadow-3xs"
              >
                <div className="font-bold text-[#18282A]">{zone.zoneName}</div>
                <div className="mt-1 text-[11px] text-[#74818A] flex items-center gap-3">
                  {zone.morningPickupTime && (
                    <span>AM: <strong className="text-[#176779] font-mono">{zone.morningPickupTime}</strong></span>
                  )}
                  {zone.afternoonPickupTime && (
                    <span>PM: <strong className="text-[#176779] font-mono">{zone.afternoonPickupTime}</strong></span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Standard Surcharge Transfer Zones */}
      {paidZones.length > 0 && (
        <div className="rounded-2xl border border-[#E5EAED] bg-white p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#176779]">
            Standard Transfer Surcharge Areas
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {paidZones.map((zone) => {
              const chargeLabel =
                zone.surchargeUnit === "PER_PERSON"
                  ? `${formatPrice(zone.surchargeAmount, zone.currency || currency)} / Person`
                  : `${formatPrice(zone.surchargeAmount, zone.currency || currency)} / Van`;

              return (
                <div
                  key={zone.id}
                  className="rounded-xl border border-[#E5EAED] bg-[#F8FAFB] p-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-1">
                    <span className="font-bold text-[#18282A]">{zone.zoneName}</span>
                    <span className="shrink-0 font-bold text-xs text-[#176779]">
                      {chargeLabel}
                    </span>
                  </div>
                  <div className="mt-2 text-[11px] text-[#74818A] flex items-center gap-3 border-t border-[#EEF2F3] pt-1.5">
                    {zone.morningPickupTime && (
                      <span>AM: <strong className="text-[#18282A] font-mono">{zone.morningPickupTime}</strong></span>
                    )}
                    {zone.afternoonPickupTime && (
                      <span>PM: <strong className="text-[#18282A] font-mono">{zone.afternoonPickupTime}</strong></span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Private Transfer Option */}
      {privateTransferZones.length > 0 && (
        <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4.5 text-xs text-slate-700 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-white border border-sky-200 shrink-0">
              <Car className="h-4 w-4 text-[#176779]" />
            </div>
            <div>
              <span className="font-bold text-sm text-[#18282A] block">
                Private Car / Van Transfer Available
              </span>
              <p className="mt-0.5 text-xs text-[#74818A]">
                Upgrade to an exclusive private vehicle from your hotel lobby directly to the pier. Selectable during checkout.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#176779] bg-white px-3 py-1.5 rounded-xl border border-sky-200 shrink-0 shadow-3xs">
            From {formatPrice(privateTransferZones[0].privateTransferCharge || 1600, currency)} / Vehicle
          </span>
        </div>
      )}
    </section>
  );
}
