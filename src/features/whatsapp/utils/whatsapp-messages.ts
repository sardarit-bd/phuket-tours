export const DEFAULT_WHATSAPP_TEMPLATES = {
  welcome: "Hello! I would like to enquire about Phuket tours and availability.",
  tourEnquiry:
    "Hello, I am interested in the {{tourName}}. Could you please share more details about availability, pricing, and booking?",
  bookingConfirmation:
    "Hello, I have completed a booking and would like assistance. My Booking Reference is {{bookingReference}}. Tour: {{tourName}}. Tour Date: {{tourDate}}.",
} as const;

export const WHATSAPP_PLACEHOLDERS = [
  { token: "{{tourName}}", label: "[Tour Name]", buttonLabel: "Insert Tour Name", description: "Tour or package name" },
  { token: "{{bookingReference}}", label: "[Booking Reference]", buttonLabel: "Insert Booking Reference", description: "Customer booking reference" },
  { token: "{{tourDate}}", label: "[Tour Date]", buttonLabel: "Insert Tour Date", description: "Scheduled tour date" },
] as const;

/**
 * Converts internal template tokens (e.g. {{tourName}}) into friendly labels
 * (e.g. [Tour Name]) for non-technical admins editing messages.
 */
export function toFriendlyTemplate(rawTemplate: string): string {
  let result = rawTemplate || "";
  for (const p of WHATSAPP_PLACEHOLDERS) {
    const key = p.token.replace(/[{}]/g, "");
    const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "gi");
    result = result.replace(regex, p.label);
  }
  return result;
}

/**
 * Converts friendly editor labels (e.g. [Tour Name]) back into internal template
 * tokens (e.g. {{tourName}}) before saving to the backend.
 */
export function fromFriendlyTemplate(friendlyTemplate: string): string {
  let result = friendlyTemplate || "";
  for (const p of WHATSAPP_PLACEHOLDERS) {
    const escapedLabel = p.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escapedLabel, "gi");
    result = result.replace(regex, p.token);
  }
  return result;
}

export interface TourEnquiryParams {
  tourName?: string | null;
}

export interface BookingContactParams {
  bookingReference?: string | null;
  tourName?: string | null;
  tourDate?: string | null;
}

/**
 * Normalizes country code + phone number into digits-only E.164 format
 * suitable for WhatsApp Click-to-Chat URLs (https://wa.me/<digits>).
 */
export function normalizeWhatsAppNumber(countryCode: string, phoneNumber: string): string {
  const cc = (countryCode || "").replace(/\D/g, "");
  let local = (phoneNumber || "").replace(/\D/g, "");
  if (!local) return "";
  if (cc && local.startsWith("0")) {
    local = local.replace(/^0+/, "");
  }
  if (cc && local.startsWith(cc) && local.length >= cc.length + 7) {
    return local;
  }
  return `${cc}${local}`;
}

export function isValidWhatsAppNumber(normalizedNumber: string | null | undefined): boolean {
  if (!normalizedNumber) return false;
  const digits = normalizedNumber.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15;
}

function interpolateTemplate(
  template: string,
  values: Record<string, string | null | undefined>
): string {
  let result = template;
  for (const [key, rawValue] of Object.entries(values)) {
    const replacement = rawValue?.trim() || "Not specified";
    const regex = new RegExp(`\\{\\{\\s*${key}\\s*\\}\\}`, "gi");
    result = result.replace(regex, replacement);
  }
  return result.replace(/\s{2,}/g, " ").trim();
}

export function buildWelcomeMessage(template?: string | null): string {
  const base = template?.trim() || DEFAULT_WHATSAPP_TEMPLATES.welcome;
  return base;
}

export function buildTourEnquiryMessage(
  template: string | null | undefined,
  params: TourEnquiryParams
): string {
  const base = template?.trim() || DEFAULT_WHATSAPP_TEMPLATES.tourEnquiry;
  const safeTourName = params.tourName?.trim() || "this Phuket tour";
  return interpolateTemplate(base, {
    tourName: safeTourName,
  });
}

export function buildBookingConfirmationMessage(
  template: string | null | undefined,
  params: BookingContactParams
): string {
  const base = template?.trim() || DEFAULT_WHATSAPP_TEMPLATES.bookingConfirmation;
  return interpolateTemplate(base, {
    bookingReference: params.bookingReference?.trim() || "Pending",
    tourName: params.tourName?.trim() || "Phuket Tour",
    tourDate: params.tourDate?.trim() || "Scheduled date",
  });
}

/**
 * Generates a WhatsApp Click-to-Chat URL with proper URL encoding.
 * Returns null when no valid business number is configured.
 */
export function buildWhatsAppClickToChatUrl(
  businessNumber: string | null | undefined,
  message?: string | null
): string | null {
  if (!isValidWhatsAppNumber(businessNumber)) {
    return null;
  }
  const digits = businessNumber!.replace(/\D/g, "");
  const trimmedMessage = message?.trim();
  if (!trimmedMessage) {
    return `https://wa.me/${digits}`;
  }
  return `https://wa.me/${digits}?text=${encodeURIComponent(trimmedMessage)}`;
}
