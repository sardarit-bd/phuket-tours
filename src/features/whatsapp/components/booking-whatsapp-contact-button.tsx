"use client";

import * as React from "react";
import { useGetPublicWhatsAppConfigQuery } from "../api/whatsapp-api";
import {
  buildBookingConfirmationMessage,
  buildWhatsAppClickToChatUrl,
} from "../utils/whatsapp-messages";
import { WhatsAppIcon } from "./whatsapp-icon";

interface BookingWhatsAppContactButtonProps {
  bookingReference?: string | null;
  tourName?: string | null;
  tourDate?: string | null;
  className?: string;
}

export function BookingWhatsAppContactButton({
  bookingReference,
  tourName,
  tourDate,
  className = "",
}: BookingWhatsAppContactButtonProps) {
  const { data } = useGetPublicWhatsAppConfigQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const config = data?.data;

  if (!config || !config.bookingConfirmationEnabled) {
    return null;
  }

  const message = buildBookingConfirmationMessage(config.bookingConfirmationTemplate, {
    bookingReference,
    tourName,
    tourDate,
  });
  const href = buildWhatsAppClickToChatUrl(config.businessNumber, message);
  if (!href) {
    return null;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contact us on WhatsApp about your booking"
      className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[#1EBE5D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176779] focus-visible:ring-offset-2 transition-colors ${className}`}
    >
      <WhatsAppIcon className="h-4 w-4 shrink-0" />
      <span>Contact Us on WhatsApp</span>
    </a>
  );
}
