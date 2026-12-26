"use client";

import * as React from "react";
import { useGetPublicWhatsAppConfigQuery } from "../api/whatsapp-api";
import {
  buildWelcomeMessage,
  buildWhatsAppClickToChatUrl,
} from "../utils/whatsapp-messages";
import { WhatsAppIcon } from "./whatsapp-icon";

export function FloatingWhatsAppButton() {
  const { data } = useGetPublicWhatsAppConfigQuery(undefined, {
    refetchOnMountOrArgChange: true,
    refetchOnFocus: true,
  });
  const config = data?.data;

  if (!config || !config.floatingButtonEnabled) {
    return null;
  }

  const message = buildWelcomeMessage(config.defaultWelcomeMessage);
  const href = buildWhatsAppClickToChatUrl(config.businessNumber, message);
  if (!href) {
    return null;
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed bottom-5 right-4 sm:bottom-6 sm:right-6 z-40 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg hover:bg-[#1EBE5D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176779] focus-visible:ring-offset-2 transition-colors"
    >
      <WhatsAppIcon className="h-5 w-5 shrink-0" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
