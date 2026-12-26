"use client";

import * as React from "react";
import { useGetPublicWhatsAppConfigQuery } from "../api/whatsapp-api";
import {
  buildTourEnquiryMessage,
  buildWhatsAppClickToChatUrl,
} from "../utils/whatsapp-messages";
import { WhatsAppIcon } from "./whatsapp-icon";

interface TourWhatsAppEnquiryButtonProps {
  tourName: string;
  className?: string;
}

export function TourWhatsAppEnquiryButton({
  tourName,
  className = "",
}: TourWhatsAppEnquiryButtonProps) {
  const { data } = useGetPublicWhatsAppConfigQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const config = data?.data;

  if (!config || !config.tourEnquiryEnabled) {
    return null;
  }

  const message = buildTourEnquiryMessage(config.tourEnquiryTemplate, { tourName });
  const href = buildWhatsAppClickToChatUrl(config.businessNumber, message);
  if (!href) {
    return null;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Enquire about ${tourName} on WhatsApp`}
      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#25D366]/40 bg-[#25D366]/10 px-4 py-3 text-sm font-semibold text-[#128C7E] hover:bg-[#25D366]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176779] focus-visible:ring-offset-2 transition-colors ${className}`}
    >
      <WhatsAppIcon className="h-4 w-4 shrink-0" />
      <span>Enquire on WhatsApp</span>
    </a>
  );
}
