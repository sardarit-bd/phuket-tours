"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { BookingEditPageView } from "@/features/bookings/components/booking-edit-page-view";

export default function AdminBookingEditPage() {
  const params = useParams<{ bookingId: string }>();
  const bookingId = params?.bookingId || "";

  return (
    <React.Suspense fallback={null}>
      <BookingEditPageView bookingId={bookingId} role="admin" />
    </React.Suspense>
  );
}
