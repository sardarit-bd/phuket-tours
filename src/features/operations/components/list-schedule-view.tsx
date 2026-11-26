"use client";

import React, { useMemo, useState } from "react";
import {
  Clock,
  Users,
  Compass,
  ArrowRight,
  MapPin,
  CalendarDays,
  Search,
  FilterX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { OperationsScheduleGroup } from "../types/operations";

export interface ListScheduleViewProps {
  groups: OperationsScheduleGroup[];
  onSelectTour: (group: OperationsScheduleGroup) => void;
  startDate: string;
  endDate: string;
}

export function ListScheduleView({
  groups,
  onSelectTour,
  startDate,
  endDate,
}: ListScheduleViewProps) {
  const [searchTerm, setSearchTerm] = useState("");

  // Sort groups chronologically: travelDate ASC, departureTime ASC, serviceTitle ASC
  const sortedGroups = useMemo(() => {
    return [...groups].sort((a, b) => {
      if (a.travelDate !== b.travelDate) {
        return a.travelDate.localeCompare(b.travelDate);
      }
      if (a.departureTime && b.departureTime) {
        return a.departureTime.localeCompare(b.departureTime);
      }
      if (a.departureTime) return -1;
      if (b.departureTime) return 1;
      const titleA = a.serviceTitle || a.serviceName || "";
      const titleB = b.serviceTitle || b.serviceName || "";
      return titleA.localeCompare(titleB);
    });
  }, [groups]);

  // Filter groups by search query
  const filteredGroups = useMemo(() => {
    if (!searchTerm.trim()) return sortedGroups;
    const term = searchTerm.toLowerCase().trim();
    return sortedGroups.filter((g) => {
      const title = (g.serviceTitle || g.serviceName || "").toLowerCase();
      const date = g.travelDate.toLowerCase();
      const time = (g.departureTime || "").toLowerCase();
      const guestMatches = g.bookings.some(
        (b) =>
          b.customerName.toLowerCase().includes(term) ||
          (b.bookingRef || "").toLowerCase().includes(term) ||
          (b.pickupLocation || "").toLowerCase().includes(term)
      );
      return (
        title.includes(term) ||
        date.includes(term) ||
        time.includes(term) ||
        guestMatches
      );
    });
  }, [sortedGroups, searchTerm]);

  return (
    <div
      className="bg-white rounded-2xl border border-[#E5EAED] shadow-xs overflow-hidden"
      data-testid="list-schedule-view"
    >
      {/* Header with Search and Range metadata */}
      <div className="p-4 sm:p-5 border-b border-[#E5EAED] bg-[#FAFCFC] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-[#176779]" />
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#18282A]">
              Scheduled Departures List
            </h2>
            <p className="text-xs text-[#74818A]">
              {startDate} – {endDate} • {filteredGroups.length} Scheduled {filteredGroups.length === 1 ? "Departure" : "Departures"}
            </p>
          </div>
        </div>

        {/* Search Filter */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#96A4AB]" />
          <input
            type="text"
            placeholder="Search tours or guests..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8.5 pr-3 py-1.5 rounded-xl border border-[#E5EAED] bg-white text-xs text-[#18282A] placeholder-[#96A4AB] focus:outline-none focus:ring-2 focus:ring-[#176779]"
            data-testid="list-view-search-input"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#96A4AB] hover:text-[#18282A]"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* List Rows */}
      {filteredGroups.length === 0 ? (
        <div className="p-12 text-center" data-testid="list-view-empty">
          <Compass className="w-10 h-10 text-[#96A4AB] mx-auto mb-3" />
          <h4 className="text-sm font-semibold text-[#18282A]">No Departures Found</h4>
          <p className="text-xs text-[#74818A] mt-1 max-w-sm mx-auto">
            {searchTerm
              ? `No tours matching "${searchTerm}". Try clearing your search term.`
              : `There are no scheduled tour departures between ${startDate} and ${endDate}.`}
          </p>
          {searchTerm && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchTerm("")}
              className="rounded-xl text-xs h-8 border-[#E5EAED] mt-3"
            >
              <FilterX className="w-3.5 h-3.5 mr-1 text-[#176779]" />
              Clear Search
            </Button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-[#E5EAED]">
          {filteredGroups.map((group, idx) => {
            const tourTitle =
              group.serviceTitle || group.serviceName || "Tour details unavailable";
            const depTime =
              group.departureTime || "Departure time not provided";

            const pickupLocations =
              group.pickupLocations ?? group.pickupSummary?.locations ?? [];
            const pickupCount =
              pickupLocations.length || group.pickupSummary?.locationsCount || 0;

            const totalCap =
              typeof group.capacity === "number"
                ? group.capacity
                : group.capacity?.total;

            return (
              <div
                key={`${group.travelDate}-${group.serviceId}-${group.departureTime || "none"}-${idx}`}
                className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#FAFCFC] transition-colors"
                data-testid={`list-tour-row-${group.serviceId}`}
              >
                {/* Thumbnail & Tour Information */}
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl bg-[#F0F6F7] border border-[#E5EAED] overflow-hidden shrink-0 flex items-center justify-center">
                    {group.serviceImage ? (
                      <img
                        src={group.serviceImage}
                        alt={tourTitle}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Compass className="w-7 h-7 text-[#176779]/60" />
                    )}
                  </div>

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-[#F5F8F9] border border-[#E5EAED] text-[#18282A]">
                        {group.travelDate}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-[#18282A] truncate">
                        {tourTitle}
                      </h3>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#74818A] flex-wrap">
                      <span className="flex items-center gap-1 font-semibold text-[#176779] bg-[#EAF3F5] px-2 py-0.5 rounded-md border border-[#176779]/20">
                        <Clock className="w-3 h-3" />
                        <span>{depTime}</span>
                      </span>

                      <span className="flex items-center gap-1 font-medium text-[#18282A]">
                        <Users className="w-3.5 h-3.5 text-[#176779]" />
                        <span>
                          {group.totalPassengers} Guests ({group.totalAdults}A • {group.totalChildren}C • {group.totalInfants}I)
                        </span>
                      </span>

                      <span>•</span>
                      <span>
                        {group.totalBookings} {group.totalBookings === 1 ? "Booking" : "Bookings"}
                      </span>

                      {pickupCount > 0 && (
                        <>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#176779]" />
                            <span>{pickupCount} Pickups</span>
                          </span>
                        </>
                      )}

                      {totalCap ? (
                        <>
                          <span>•</span>
                          <span className="text-emerald-700 font-medium">
                            Capacity: {group.totalPassengers} / {totalCap} pax
                          </span>
                        </>
                      ) : null}
                    </div>
                  </div>
                </div>

                {/* Right: View Details Action */}
                <div className="flex items-center justify-end shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#E5EAED]">
                  <Button
                    onClick={() => onSelectTour(group)}
                    className="bg-[#176779] hover:bg-[#135664] text-white text-xs h-9 px-4 rounded-xl shadow-xs font-semibold cursor-pointer w-full md:w-auto"
                    data-testid={`list-view-details-btn-${group.serviceId}`}
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
