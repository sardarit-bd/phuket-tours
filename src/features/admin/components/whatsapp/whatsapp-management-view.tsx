"use client";

import * as React from "react";
import {
  MessageCircle,
  Save,
  CheckCircle2,
  AlertCircle,
  Plus,
  Phone,
  SlidersHorizontal,
  MessageSquareText,
} from "lucide-react";
import type { CountryCode } from "libphonenumber-js";
import {
  useGetAdminWhatsAppSettingsQuery,
  useUpdateAdminWhatsAppSettingsMutation,
} from "@/features/whatsapp/api/whatsapp-api";
import {
  buildWelcomeMessage,
  buildTourEnquiryMessage,
  buildBookingConfirmationMessage,
  toFriendlyTemplate,
  fromFriendlyTemplate,
} from "@/features/whatsapp/utils/whatsapp-messages";
import {
  DEFAULT_COUNTRY_ISO,
  findCountryByIso,
  resolveCountryFromSavedConfig,
  validateAndNormalizePhone,
} from "@/features/whatsapp/utils/country-codes";
import { CountryCodeSelector } from "./country-code-selector";
import { formatErrorMessage } from "@/features/auth/utils/error-mapper";

const SAMPLE_PREVIEW_DATA = {
  tourName: "Phi Phi Island Speedboat Tour",
  bookingReference: "PT-12345",
  tourDate: "December 30, 2026",
};

interface FormSnapshot {
  countryIso: CountryCode;
  phoneNumber: string;
  floatingButtonEnabled: boolean;
  tourEnquiryEnabled: boolean;
  bookingConfirmationEnabled: boolean;
  defaultWelcomeMessage: string;
  tourEnquiryTemplate: string;
  bookingConfirmationTemplate: string;
}

export function WhatsAppManagementView() {
  const { data, isLoading, isError, refetch } = useGetAdminWhatsAppSettingsQuery();
  const [updateSettings, { isLoading: isSaving }] = useUpdateAdminWhatsAppSettingsMutation();

  const [countryIso, setCountryIso] = React.useState<CountryCode>(DEFAULT_COUNTRY_ISO);
  const [phoneNumber, setPhoneNumber] = React.useState("");
  const [floatingButtonEnabled, setFloatingButtonEnabled] = React.useState(false);
  const [tourEnquiryEnabled, setTourEnquiryEnabled] = React.useState(true);
  const [bookingConfirmationEnabled, setBookingConfirmationEnabled] = React.useState(true);
  const [defaultWelcomeMessage, setDefaultWelcomeMessage] = React.useState("");
  const [tourEnquiryTemplate, setTourEnquiryTemplate] = React.useState("");
  const [bookingConfirmationTemplate, setBookingConfirmationTemplate] = React.useState("");

  const [savedSnapshot, setSavedSnapshot] = React.useState<FormSnapshot | null>(null);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const tourTextareaRef = React.useRef<HTMLTextAreaElement | null>(null);
  const bookingTextareaRef = React.useRef<HTMLTextAreaElement | null>(null);

  React.useEffect(() => {
    const cfg = data?.data;
    if (!cfg) return;
    const resolvedCountry = resolveCountryFromSavedConfig(cfg.countryCode, cfg.phoneNumber);
    const next: FormSnapshot = {
      countryIso: resolvedCountry.iso,
      phoneNumber: cfg.phoneNumber || "",
      floatingButtonEnabled: Boolean(cfg.floatingButtonEnabled),
      tourEnquiryEnabled: Boolean(cfg.tourEnquiryEnabled),
      bookingConfirmationEnabled: Boolean(cfg.bookingConfirmationEnabled),
      defaultWelcomeMessage: toFriendlyTemplate(cfg.defaultWelcomeMessage || ""),
      tourEnquiryTemplate: toFriendlyTemplate(cfg.tourEnquiryTemplate || ""),
      bookingConfirmationTemplate: toFriendlyTemplate(cfg.bookingConfirmationTemplate || ""),
    };
    setCountryIso(next.countryIso);
    setPhoneNumber(next.phoneNumber);
    setFloatingButtonEnabled(next.floatingButtonEnabled);
    setTourEnquiryEnabled(next.tourEnquiryEnabled);
    setBookingConfirmationEnabled(next.bookingConfirmationEnabled);
    setDefaultWelcomeMessage(next.defaultWelcomeMessage);
    setTourEnquiryTemplate(next.tourEnquiryTemplate);
    setBookingConfirmationTemplate(next.bookingConfirmationTemplate);
    setSavedSnapshot(next);
  }, [data]);

  const hasUnsavedChanges = React.useMemo(() => {
    if (!savedSnapshot) return false;
    return (
      countryIso !== savedSnapshot.countryIso ||
      phoneNumber !== savedSnapshot.phoneNumber ||
      floatingButtonEnabled !== savedSnapshot.floatingButtonEnabled ||
      tourEnquiryEnabled !== savedSnapshot.tourEnquiryEnabled ||
      bookingConfirmationEnabled !== savedSnapshot.bookingConfirmationEnabled ||
      defaultWelcomeMessage !== savedSnapshot.defaultWelcomeMessage ||
      tourEnquiryTemplate !== savedSnapshot.tourEnquiryTemplate ||
      bookingConfirmationTemplate !== savedSnapshot.bookingConfirmationTemplate
    );
  }, [
    savedSnapshot,
    countryIso,
    phoneNumber,
    floatingButtonEnabled,
    tourEnquiryEnabled,
    bookingConfirmationEnabled,
    defaultWelcomeMessage,
    tourEnquiryTemplate,
    bookingConfirmationTemplate,
  ]);

  // Warn before leaving page with unsaved changes
  React.useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Auto-dismiss success banner
  React.useEffect(() => {
    if (!successMessage) return;
    const timer = setTimeout(() => setSuccessMessage(null), 5000);
    return () => clearTimeout(timer);
  }, [successMessage]);

  const selectedCountry = React.useMemo(() => findCountryByIso(countryIso), [countryIso]);
  const phoneValidation = React.useMemo(
    () => validateAndNormalizePhone(countryIso, phoneNumber),
    [countryIso, phoneNumber]
  );
  const hasValidNumber = phoneValidation.isValid;

  const insertLabelAtCursor = (
    textareaRef: React.RefObject<HTMLTextAreaElement | null>,
    currentValue: string,
    setter: React.Dispatch<React.SetStateAction<string>>,
    label: string
  ) => {
    const el = textareaRef.current;
    if (!el) {
      setter((prev) => `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${label}`);
      return;
    }
    const start = el.selectionStart ?? currentValue.length;
    const end = el.selectionEnd ?? currentValue.length;
    const before = currentValue.slice(0, start);
    const after = currentValue.slice(end);
    const prefix = before && !before.endsWith(" ") ? " " : "";
    const suffix = after && !after.startsWith(" ") ? " " : "";
    const nextValue = `${before}${prefix}${label}${suffix}${after}`;
    setter(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + prefix.length + label.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (phoneNumber.trim() && !hasValidNumber) {
      setErrorMessage(
        `Please enter a valid phone number for ${selectedCountry.name} (+${selectedCountry.dialCode}).`
      );
      return;
    }

    if ((floatingButtonEnabled || tourEnquiryEnabled || bookingConfirmationEnabled) && !hasValidNumber) {
      setErrorMessage(
        "Please enter a valid WhatsApp business number before turning on customer contact options."
      );
      return;
    }

    try {
      const payload = {
        countryCode: selectedCountry.dialCode,
        phoneNumber: phoneNumber.trim(),
        floatingButtonEnabled,
        tourEnquiryEnabled,
        bookingConfirmationEnabled,
        defaultWelcomeMessage: fromFriendlyTemplate(defaultWelcomeMessage).trim(),
        tourEnquiryTemplate: fromFriendlyTemplate(tourEnquiryTemplate).trim(),
        bookingConfirmationTemplate: fromFriendlyTemplate(bookingConfirmationTemplate).trim(),
      };

      const res = await updateSettings(payload).unwrap();
      const saved = res?.data;
      if (saved) {
        setSavedSnapshot({
          countryIso: selectedCountry.iso,
          phoneNumber: saved.phoneNumber || phoneNumber.trim(),
          floatingButtonEnabled: Boolean(saved.floatingButtonEnabled),
          tourEnquiryEnabled: Boolean(saved.tourEnquiryEnabled),
          bookingConfirmationEnabled: Boolean(saved.bookingConfirmationEnabled),
          defaultWelcomeMessage: toFriendlyTemplate(saved.defaultWelcomeMessage || ""),
          tourEnquiryTemplate: toFriendlyTemplate(saved.tourEnquiryTemplate || ""),
          bookingConfirmationTemplate: toFriendlyTemplate(saved.bookingConfirmationTemplate || ""),
        });
      }
      setSuccessMessage("Your WhatsApp settings have been saved.");
    } catch (err) {
      setErrorMessage(
        formatErrorMessage(err, {
          context: "admin",
          fallback: "Could not save WhatsApp settings. Please try again.",
        })
      );
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
        <div className="h-44 animate-pulse rounded-2xl bg-muted" />
        <div className="h-48 animate-pulse rounded-2xl bg-muted" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-destructive mb-2" />
          <p className="text-base font-semibold text-destructive">
            Unable to load WhatsApp Management
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Please check your connection or permissions and try again.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-lg bg-[#176779] px-5 py-2 text-sm font-semibold text-white hover:bg-[#125261]"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  const previewWelcome = buildWelcomeMessage(fromFriendlyTemplate(defaultWelcomeMessage));
  const previewTour = buildTourEnquiryMessage(fromFriendlyTemplate(tourEnquiryTemplate), {
    tourName: SAMPLE_PREVIEW_DATA.tourName,
  });
  const previewBooking = buildBookingConfirmationMessage(
    fromFriendlyTemplate(bookingConfirmationTemplate),
    SAMPLE_PREVIEW_DATA
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6 lg:p-8">
      {/* Page Header */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/15 text-[#128C7E]">
            <MessageCircle className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              WhatsApp Management
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Manage your WhatsApp contact options and customer messages in one place.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {hasUnsavedChanges && (
            <span className="inline-flex items-center rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              Unsaved changes
            </span>
          )}
          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              hasValidNumber
                ? "bg-emerald-100 text-emerald-800"
                : "bg-slate-100 text-slate-700"
            }`}
          >
            {hasValidNumber ? "Number Configured" : "Not Configured"}
          </span>
        </div>
      </header>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section A: WhatsApp Business Number */}
        <section className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-5">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <Phone className="h-5 w-5 text-[#176779]" />
            <div>
              <h2 className="text-base font-bold text-foreground">WhatsApp Business Number</h2>
              <p className="text-xs text-muted-foreground">
                Enter the phone number customers will message when they click a WhatsApp button.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="wa-country-selector" className="block text-xs font-semibold text-foreground mb-1.5">
                Country Code
              </label>
              <CountryCodeSelector
                id="wa-country-selector"
                value={countryIso}
                onChange={(country) => setCountryIso(country.iso)}
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="wa-phone-input" className="block text-xs font-semibold text-foreground mb-1.5">
                Phone Number
              </label>
              <input
                id="wa-phone-input"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Enter local phone number"
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[#176779]"
              />
            </div>
          </div>

          <div className="rounded-xl bg-muted/40 px-4 py-3 text-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span className="text-muted-foreground">Final WhatsApp contact number:</span>
            <span className="font-semibold text-foreground">
              {hasValidNumber ? phoneValidation.formattedInternational : "Not set yet"}
            </span>
          </div>
        </section>

        {/* Section B: Customer Contact Options */}
        <section className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-4">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <SlidersHorizontal className="h-5 w-5 text-[#176779]" />
            <div>
              <h2 className="text-base font-bold text-foreground">Customer Contact Options</h2>
              <p className="text-xs text-muted-foreground">
                Choose where WhatsApp contact buttons appear on your website.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="flex items-center justify-between gap-4 rounded-xl border border-border p-4 cursor-pointer hover:bg-muted/20 transition-colors">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Website Floating WhatsApp Button
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Show a WhatsApp button across public website pages.
                </p>
              </div>
              <input
                type="checkbox"
                checked={floatingButtonEnabled}
                onChange={(e) => setFloatingButtonEnabled(e.target.checked)}
                aria-label="Website Floating WhatsApp Button"
                className="h-5 w-5 accent-[#176779] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-border p-4 cursor-pointer hover:bg-muted/20 transition-colors">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Tour Enquiry Button
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Allow customers to enquire about individual tours.
                </p>
              </div>
              <input
                type="checkbox"
                checked={tourEnquiryEnabled}
                onChange={(e) => setTourEnquiryEnabled(e.target.checked)}
                aria-label="Tour Enquiry Button"
                className="h-5 w-5 accent-[#176779] cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between gap-4 rounded-xl border border-border p-4 cursor-pointer hover:bg-muted/20 transition-colors">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Booking Assistance Button
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Allow customers to contact the business about their bookings.
                </p>
              </div>
              <input
                type="checkbox"
                checked={bookingConfirmationEnabled}
                onChange={(e) => setBookingConfirmationEnabled(e.target.checked)}
                aria-label="Booking Assistance Button"
                className="h-5 w-5 accent-[#176779] cursor-pointer"
              />
            </label>
          </div>
        </section>

        {/* Section C: Customer Message Templates */}
        <section className="rounded-2xl border border-border bg-card p-6 shadow-2xs space-y-6">
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <MessageSquareText className="h-5 w-5 text-[#176779]" />
            <div>
              <h2 className="text-base font-bold text-foreground">Customer Message Templates</h2>
              <p className="text-xs text-muted-foreground">
                These details will automatically be added to the message when a customer clicks the WhatsApp button.
              </p>
            </div>
          </div>

          {/* 1. Welcome Message */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
            <div className="lg:col-span-3 space-y-2">
              <label htmlFor="wa-editor-welcome" className="block text-sm font-semibold text-foreground">
                1. Welcome Message
              </label>
              <p className="text-xs text-muted-foreground">
                Used when a visitor clicks the floating WhatsApp button on your website.
              </p>
              <textarea
                id="wa-editor-welcome"
                rows={3}
                value={defaultWelcomeMessage}
                onChange={(e) => setDefaultWelcomeMessage(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[#176779]"
              />
            </div>
            <div className="lg:col-span-2 rounded-xl border border-emerald-200/80 bg-[#E7FFDB]/50 p-4 flex flex-col justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 mb-2">
                Sample Preview (Example Data)
              </p>
              <div className="rounded-xl rounded-tl-none bg-white p-3 text-xs leading-relaxed text-slate-800 shadow-2xs">
                {previewWelcome}
              </div>
            </div>
          </div>

          {/* 2. Tour Enquiry Message */}
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-5 lg:grid-cols-5">
            <div className="lg:col-span-3 space-y-2">
              <label htmlFor="wa-editor-tour" className="block text-sm font-semibold text-foreground">
                2. Tour Enquiry Message
              </label>
              <p className="text-xs text-muted-foreground">
                Used when a customer enquires from a Tour Details page.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    insertLabelAtCursor(
                      tourTextareaRef,
                      tourEnquiryTemplate,
                      setTourEnquiryTemplate,
                      "[Tour Name]"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#176779]/30 bg-[#176779]/5 px-2.5 py-1 text-xs font-semibold text-[#176779] hover:bg-[#176779]/10 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Insert Tour Name
                </button>
              </div>
              <textarea
                ref={tourTextareaRef}
                id="wa-editor-tour"
                rows={3}
                value={tourEnquiryTemplate}
                onChange={(e) => setTourEnquiryTemplate(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[#176779]"
              />
            </div>
            <div className="lg:col-span-2 rounded-xl border border-emerald-200/80 bg-[#E7FFDB]/50 p-4 flex flex-col justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 mb-2">
                Sample Preview (Example Data)
              </p>
              <div className="rounded-xl rounded-tl-none bg-white p-3 text-xs leading-relaxed text-slate-800 shadow-2xs">
                {previewTour}
              </div>
            </div>
          </div>

          {/* 3. Booking Assistance Message */}
          <div className="grid grid-cols-1 gap-4 border-t border-border pt-5 lg:grid-cols-5">
            <div className="lg:col-span-3 space-y-2">
              <label htmlFor="wa-editor-booking" className="block text-sm font-semibold text-foreground">
                3. Booking Assistance Message
              </label>
              <p className="text-xs text-muted-foreground">
                Used when a customer clicks WhatsApp from their Booking Confirmation page.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    insertLabelAtCursor(
                      bookingTextareaRef,
                      bookingConfirmationTemplate,
                      setBookingConfirmationTemplate,
                      "[Booking Reference]"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#176779]/30 bg-[#176779]/5 px-2.5 py-1 text-xs font-semibold text-[#176779] hover:bg-[#176779]/10 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Insert Booking Reference
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertLabelAtCursor(
                      bookingTextareaRef,
                      bookingConfirmationTemplate,
                      setBookingConfirmationTemplate,
                      "[Tour Name]"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#176779]/30 bg-[#176779]/5 px-2.5 py-1 text-xs font-semibold text-[#176779] hover:bg-[#176779]/10 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Insert Tour Name
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertLabelAtCursor(
                      bookingTextareaRef,
                      bookingConfirmationTemplate,
                      setBookingConfirmationTemplate,
                      "[Tour Date]"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#176779]/30 bg-[#176779]/5 px-2.5 py-1 text-xs font-semibold text-[#176779] hover:bg-[#176779]/10 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Insert Tour Date
                </button>
              </div>
              <textarea
                ref={bookingTextareaRef}
                id="wa-editor-booking"
                rows={3}
                value={bookingConfirmationTemplate}
                onChange={(e) => setBookingConfirmationTemplate(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-[#176779]"
              />
            </div>
            <div className="lg:col-span-2 rounded-xl border border-emerald-200/80 bg-[#E7FFDB]/50 p-4 flex flex-col justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-800 mb-2">
                Sample Preview (Example Data)
              </p>
              <div className="rounded-xl rounded-tl-none bg-white p-3 text-xs leading-relaxed text-slate-800 shadow-2xs">
                {previewBooking}
              </div>
            </div>
          </div>
        </section>

        {/* Save Bar */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-border bg-card px-6 py-4 shadow-2xs">
          <p className="text-xs text-muted-foreground">
            {hasUnsavedChanges
              ? "You have unsaved changes. Click Save Changes to apply them to your website."
              : "All changes are saved."}
          </p>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#176779] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#125261] disabled:opacity-60 transition-colors"
          >
            <Save className="h-4 w-4" />
            {isSaving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
