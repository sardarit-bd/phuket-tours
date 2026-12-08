"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { BookingDetailsPageView } from "@/features/bookings/components/booking-details-page-view";

export default function StaffBookingDetailsPage() {
  const params = useParams<{ bookingId: string }>();
  const bookingId = params?.bookingId || "";

  return (
    <React.Suspense fallback={null}>
      <BookingDetailsPageView bookingId={bookingId} role="staff" />
    </React.Suspense>
  );
}
