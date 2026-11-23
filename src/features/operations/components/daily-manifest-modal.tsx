"use client";

import React, { useRef } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, MapPin, Calendar, Clock, Phone, AlertCircle, Users } from "lucide-react";
import type { OperationsScheduleGroup } from "../types/operations";

interface DailyManifestModalProps {
  isOpen?: boolean;
  open?: boolean;
  onClose?: () => void;
  onOpenChange?: (open: boolean) => void;
  date: string;
  groups: OperationsScheduleGroup[];
}

export function DailyManifestModal({
  isOpen,
  open,
  onClose,
  onOpenChange,
  date,
  groups,
}: DailyManifestModalProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  const effectiveOpen = open ?? isOpen ?? false;
  const handleClose = () => {
    if (onClose) onClose();
    if (onOpenChange) onOpenChange(false);
  };

  const handlePrint = () => {
    window.print();
  };

  const totalGuests = groups.reduce((acc, g) => acc + g.totalPassengers, 0);
  const totalBookings = groups.reduce((acc, g) => acc + g.totalBookings, 0);

  return (
    <Dialog
      isOpen={effectiveOpen}
      onClose={handleClose}
      size="2xl"
      title="Daily Tour Manifest"
      description={`Operational guest roster and logistics for ${date}`}
      className="p-0 overflow-hidden"
    >
      <div className="flex flex-col max-h-[82vh]">
        {/* Header Action Bar */}
        <div className="px-6 py-3 bg-[#F8FAFB] border-b border-[#E5EAED] flex items-center justify-between print:hidden">
          <div className="text-xs text-[#74818A]">
            Manifest preview for <span className="font-semibold text-[#18282A]">{date}</span> • {totalBookings} Bookings • {totalGuests} Guests
          </div>
          <Button
            onClick={handlePrint}
            className="bg-[#176779] hover:bg-[#135664] text-white flex items-center gap-2 h-8 text-xs font-semibold rounded-xl"
          >
            <Printer className="w-4 h-4" />
            Print Manifest
          </Button>
        </div>

        {/* Printable Area */}
        <div
          ref={contentRef}
          className="p-6 overflow-y-auto flex-1 text-[#18282A] print:p-0 print:overflow-visible print:text-black"
        >
          <div className="border-b-2 border-[#18282A] pb-4 mb-6">
            <div className="flex justify-between items-start">
              <div>
                <h1 className="text-2xl font-black tracking-tight text-[#18282A] uppercase">
                  PhuketTours Daily Manifest
                </h1>
                <div className="flex items-center gap-3 mt-2 text-xs text-[#74818A] flex-wrap">
                  <span className="flex items-center gap-1 font-semibold text-[#18282A]">
                    <Calendar className="w-3.5 h-3.5 text-[#176779]" />
                    Date: {date}
                  </span>
                  <span>•</span>
                  <span>
                    Departures / Groups: <strong>{groups.length}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Total Bookings: <strong>{totalBookings}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Total Passengers: <strong>{totalGuests}</strong>
                  </span>
                </div>
              </div>
              <div className="text-right text-xs text-[#96A4AB]">
                Printed: {new Date().toLocaleDateString()}
                <div className="font-semibold text-rose-600 mt-1 uppercase text-[10px] tracking-wide">
                  Confidential • Operations Only
                </div>
              </div>
            </div>
          </div>

          {groups.length === 0 ? (
            <div className="text-center py-12 text-[#74818A]">
              No operational departures scheduled for {date}.
            </div>
          ) : (
            <div className="space-y-6">
              {groups.map((group, groupIdx) => (
                <div
                  key={`${group.serviceId}-${group.departureTime || "none"}-${groupIdx}`}
                  className="border border-[#E5EAED] rounded-xl overflow-hidden break-inside-avoid shadow-xs print:shadow-none print:border-black"
                >
                  {/* Group Header */}
                  <div className="bg-[#F8FAFB] px-4 py-3 border-b border-[#E5EAED] flex flex-wrap justify-between items-center gap-2 print:bg-gray-100">
                    <div>
                      <h2 className="text-base font-bold text-[#18282A]">
                        {group.serviceTitle || group.serviceName || "Tour Departure"}
                      </h2>
                      <div className="flex items-center gap-3 text-xs text-[#74818A] mt-0.5 flex-wrap">
                        <span className="flex items-center gap-1 font-medium text-[#176779]">
                          <Clock className="w-3.5 h-3.5" />
                          Departure: {group.departureTime || "Time not specified"}
                        </span>
                        {(() => {
                          const totalCap =
                            typeof group.capacity === "number"
                              ? group.capacity
                              : group.capacity?.total;
                          if (!totalCap) return null;
                          return (
                            <span>
                              Daily Capacity: {group.totalPassengers} / {totalCap} pax
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-semibold bg-white px-3 py-1 rounded-lg border border-[#E5EAED] text-[#18282A]">
                      <Users className="w-3.5 h-3.5 text-[#176779]" />
                      <span>{group.totalPassengers} Guests</span>
                      <span className="text-[#96A4AB]">|</span>
                      <span className="text-[#74818A] font-normal">
                        ({group.totalAdults}A • {group.totalChildren}C • {group.totalInfants}I)
                      </span>
                    </div>
                  </div>

                  {/* Bookings Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-white border-b border-[#E5EAED] text-[#74818A] font-semibold uppercase tracking-wider text-[11px]">
                          <th className="py-2.5 px-3 w-10 text-center">#</th>
                          <th className="py-2.5 px-3 w-28">Booking Ref</th>
                          <th className="py-2.5 px-3">Lead Guest</th>
                          <th className="py-2.5 px-3">Phone</th>
                          <th className="py-2.5 px-3 w-24 text-center">Party</th>
                          <th className="py-2.5 px-3">Pickup Location</th>
                          <th className="py-2.5 px-3">Special Instructions</th>
                          <th className="py-2.5 px-3 w-24 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5EAED]">
                        {group.bookings.map((booking, bIdx) => {
                          const leadRef =
                            booking.bookingRef ||
                            booking.reference ||
                            `#${booking.id.slice(0, 8)}`;
                          const guestCount =
                            booking.totalGuests ??
                            booking.totalPassengers ??
                            (booking.adults + booking.children + booking.infants);

                          return (
                            <tr
                              key={booking.id}
                              className="hover:bg-[#F8FAFB] print:hover:bg-transparent"
                            >
                              <td className="py-2.5 px-3 text-center text-[#96A4AB] font-mono">
                                {bIdx + 1}
                              </td>
                              <td className="py-2.5 px-3 font-semibold text-[#18282A] font-mono">
                                {leadRef}
                              </td>
                              <td className="py-2.5 px-3 font-medium text-[#18282A]">
                                {booking.customerName}
                              </td>
                              <td className="py-2.5 px-3 text-[#74818A]">
                                {booking.customerPhone || "—"}
                              </td>
                              <td className="py-2.5 px-3 text-center font-medium">
                                {guestCount}{" "}
                                <span className="text-[10px] text-[#74818A] font-normal">
                                  ({booking.adults}A
                                  {booking.children > 0 ? `+${booking.children}C` : ""}
                                  {booking.infants > 0 ? `+${booking.infants}I` : ""})
                                </span>
                              </td>
                            <td className="py-2.5 px-3 text-[#18282A]">
                              {booking.pickupLocation ? (
                                <div className="flex items-start gap-1">
                                  <MapPin className="w-3.5 h-3.5 text-[#176779] shrink-0 mt-0.5" />
                                  <span>{booking.pickupLocation}</span>
                                </div>
                              ) : (
                                <span className="text-[#96A4AB] italic">Self-check-in / None</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-[#18282A]">
                              {booking.specialInstructions ? (
                                <span className="inline-block bg-amber-50 text-amber-900 px-2 py-0.5 rounded border border-amber-200">
                                  {booking.specialInstructions}
                                </span>
                              ) : (
                                <span className="text-[#96A4AB]">—</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                  booking.fulfillmentStatus === "FULFILLED"
                                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                                    : booking.fulfillmentStatus === "IN_PROGRESS"
                                    ? "bg-sky-50 text-sky-800 border border-sky-200"
                                    : "bg-gray-100 text-gray-700 border border-gray-200"
                                }`}
                              >
                                {booking.fulfillmentStatus.replace("_", " ")}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
