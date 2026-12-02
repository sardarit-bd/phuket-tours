"use client";

import * as React from "react";
import { CheckoutPaymentMethodsSection } from "./checkout-payment-methods-section";
import {
  Save,
  AlertTriangle,
  CheckCircle2,
  Lock,
  KeyRound,
  RefreshCw,
  AlertCircle,
  ShieldAlert,
  CreditCard,
} from "lucide-react";
import { CustomSelect, type SelectOption } from "@/components/ui/custom-select";
import { OmiseLogo } from "@/components/ui/payment-provider-logos";
import type {
  PaymentGatewaySummary,
  OmisePaymentConfigSummary,
  UpdatePaymentSettingsInput,
} from "../../types/admin-settings";

interface PaymentSettingsTabProps {
  initialData: PaymentGatewaySummary;
  onSave: (input: UpdatePaymentSettingsInput) => Promise<void>;
  isLoading: boolean;
}

const ENVIRONMENT_OPTIONS: SelectOption<"sandbox" | "live">[] = [
  { value: "sandbox", label: "Sandbox / Test Mode (Safe for testing)" },
  { value: "live", label: "Live Production Mode (Real charges)" },
];

export function PaymentSettingsTab({
  initialData,
  onSave,
  isLoading,
}: PaymentSettingsTabProps) {
  // Omise state
  const omiseInitial: OmisePaymentConfigSummary = initialData.omise || {
    enabled: initialData.enabled ?? true,
    environment: initialData.environment || "sandbox",
    publicKey: initialData.publishableKey || "",
    hasSecretKey: initialData.hasSecretKey ?? false,
    maskedSecretKey: initialData.maskedSecretKey || "",
    hasWebhookSecret: false,
    maskedWebhookSecret: "",
    configured: initialData.hasSecretKey ?? false,
    source: "database",
  };

  const [omiseEnabled, setOmiseEnabled] = React.useState(omiseInitial.enabled);
  const [omiseEnv, setOmiseEnv] = React.useState<"sandbox" | "live">(omiseInitial.environment);
  const [omisePublicKey, setOmisePublicKey] = React.useState(omiseInitial.publicKey);
  const [isReplacingOmiseSecret, setIsReplacingOmiseSecret] = React.useState(false);
  const [newOmiseSecret, setNewOmiseSecret] = React.useState("");
  const [isReplacingOmiseWebhook, setIsReplacingOmiseWebhook] = React.useState(false);
  const [newOmiseWebhook, setNewOmiseWebhook] = React.useState("");

  // Live Confirmation Dialog
  const [showLiveConfirmModal, setShowLiveConfirmModal] = React.useState(false);
  const [liveModeConfirmed, setLiveModeConfirmed] = React.useState(false);

  // Compute dirty state
  const isDirty =
    omiseEnabled !== omiseInitial.enabled ||
    omiseEnv !== omiseInitial.environment ||
    omisePublicKey !== omiseInitial.publicKey ||
    (isReplacingOmiseSecret && newOmiseSecret.trim().length > 0) ||
    (isReplacingOmiseWebhook && newOmiseWebhook.trim().length > 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (omiseEnv === "live" && omiseInitial.environment !== "live") {
      setShowLiveConfirmModal(true);
      return;
    }

    await performSave(false);
  };

  const performSave = async (confirmedLive: boolean) => {
    const payload: UpdatePaymentSettingsInput = {
      activeProvider: "omise",
      providerName: "Omise Card Payment",
      enabled: omiseEnabled,
      environment: omiseEnv,
      confirmLiveMode: confirmedLive || liveModeConfirmed,
      publishableKey: omisePublicKey.trim(),
      omise: {
        enabled: omiseEnabled,
        environment: omiseEnv,
        publicKey: omisePublicKey.trim(),
      },
    };

    const omisePayload: NonNullable<UpdatePaymentSettingsInput["omise"]> = {
      enabled: omiseEnabled,
      environment: omiseEnv,
      publicKey: omisePublicKey.trim(),
    };

    if (isReplacingOmiseSecret && newOmiseSecret.trim().length > 0) {
      omisePayload.secretKey = newOmiseSecret.trim();
      payload.secretKey = newOmiseSecret.trim();
    }
    if (isReplacingOmiseWebhook && newOmiseWebhook.trim().length > 0) {
      omisePayload.webhookSecret = newOmiseWebhook.trim();
    }

    payload.omise = omisePayload;

    await onSave(payload);
    setIsReplacingOmiseSecret(false);
    setNewOmiseSecret("");
    setIsReplacingOmiseWebhook(false);
    setNewOmiseWebhook("");
    setShowLiveConfirmModal(false);
    setLiveModeConfirmed(false);
  };

  const omiseEffectiveEnabled = omiseInitial.enabled && omiseInitial.configured;
  const omiseSourceLabel =
    omiseInitial.source === "database"
      ? "Configured via Database"
      : omiseInitial.source === "environment"
      ? "Configured via Environment"
      : "Not Configured";

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Active Payment Gateway Overview Card */}
        <div className="rounded-[12px] border border-[#00A699] bg-[#E8F8F5]/30 p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white border border-[#E5EAED] shadow-2xs">
                <OmiseLogo className="h-5 w-auto" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-outfit font-bold text-sm text-[#18282A]">Omise Card Payment</h3>
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#00A699]/10 px-2 py-0.5 text-[11px] font-semibold text-[#00A699]">
                    Active Gateway
                  </span>
                </div>
                <p className="text-xs text-[#74818A] mt-0.5">
                  Primary payment provider for customer checkout and payment links (Visa, Mastercard, JCB).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  omiseEffectiveEnabled
                    ? "bg-[#E6F4EA] text-[#137333]"
                    : "bg-[#F1F3F4] text-[#5F6368]"
                }`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${omiseEffectiveEnabled ? "bg-[#137333]" : "bg-[#5F6368]"}`} />
                {omiseEffectiveEnabled ? "Gateway Active" : "Gateway Inactive"}
              </span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 pt-3 border-t border-[#E5EAED]/60 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 font-medium ${
                omiseInitial.configured ? "text-[#137333]" : "text-[#D97706]"
              }`}
            >
              {omiseInitial.configured ? "Credentials Configured" : "Needs Secret Key"}
            </span>
            <span className="text-[#9AA0A6]">•</span>
            <span className="text-[#5F6368]">{omiseSourceLabel}</span>
            <span className="text-[#9AA0A6]">•</span>
            <span className="text-[#5F6368]">Currency: THB</span>
          </div>
        </div>

        {/* Omise Configuration Form */}
        <div className="rounded-[12px] border border-[#E5EAED] bg-white p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-4 mb-6 border-b border-[#F0F4F6] gap-2">
            <div>
              <h3 className="font-outfit text-base font-bold text-[#18282A]">
                Omise Gateway Configuration
              </h3>
              <p className="text-xs text-[#74818A]">
                Configure Omise public key, secret key, and webhook signature verification secret.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {omiseEnv === "live" ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FFF0E6] text-[#FF5A5F]">
                  <AlertTriangle className="h-3.5 w-3.5" /> LIVE PRODUCTION MODE
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#EBF3FF] text-[#0066CC]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> SANDBOX MODE
                </span>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Omise Environment */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#18282A] uppercase tracking-wider">
                  Environment
                </label>
                <CustomSelect<"sandbox" | "live">
                  options={ENVIRONMENT_OPTIONS}
                  value={omiseEnv}
                  onChange={setOmiseEnv}
                />
              </div>

              {/* Omise Public Key */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#18282A] uppercase tracking-wider">
                  Public Key (pkey)
                </label>
                <input
                  type="text"
                  value={omisePublicKey}
                  onChange={(e) => setOmisePublicKey(e.target.value)}
                  className="w-full rounded-[8px] border border-[#D5DDE2] bg-white px-3.5 py-2.5 text-xs font-mono text-[#18282A] placeholder-[#74818A] focus:border-[#00A699] focus:outline-none focus:ring-1 focus:ring-[#00A699]"
                  placeholder="pkey_test_... or pkey_..."
                />
              </div>
            </div>

            {/* Omise Secret Key */}
            <div className="space-y-2 rounded-[8px] border border-[#F0F4F6] bg-[#FAFCFD] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-[#74818A]" />
                  <span className="text-xs font-semibold text-[#18282A]">Omise Secret Key (skey)</span>
                </div>
                {omiseInitial.hasSecretKey && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#137333]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Key Saved & Active
                  </span>
                )}
              </div>

              {omiseInitial.hasSecretKey && !isReplacingOmiseSecret ? (
                <div className="flex items-center justify-between rounded-[6px] border border-[#E5EAED] bg-white px-3 py-2 text-xs">
                  <span className="font-mono text-[#74818A]">{omiseInitial.maskedSecretKey}</span>
                  <button
                    type="button"
                    onClick={() => setIsReplacingOmiseSecret(true)}
                    className="text-xs font-semibold text-[#00A699] hover:underline cursor-pointer"
                  >
                    Replace Key
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newOmiseSecret}
                    onChange={(e) => setNewOmiseSecret(e.target.value)}
                    placeholder="skey_test_... or skey_..."
                    className="w-full rounded-[6px] border border-[#D5DDE2] bg-white px-3 py-2 text-xs font-mono text-[#18282A] focus:border-[#00A699] focus:outline-none focus:ring-1 focus:ring-[#00A699]"
                  />
                  {isReplacingOmiseSecret && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsReplacingOmiseSecret(false);
                        setNewOmiseSecret("");
                      }}
                      className="text-xs text-[#74818A] hover:underline cursor-pointer"
                    >
                      Cancel replacement
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Omise Webhook Signing Secret */}
            <div className="space-y-2 rounded-[8px] border border-[#F0F4F6] bg-[#FAFCFD] p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4 text-[#74818A]" />
                  <span className="text-xs font-semibold text-[#18282A]">Webhook Endpoint Signature Secret</span>
                </div>
                {omiseInitial.hasWebhookSecret && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#137333]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Secret Saved
                  </span>
                )}
              </div>

              {omiseInitial.hasWebhookSecret && !isReplacingOmiseWebhook ? (
                <div className="flex items-center justify-between rounded-[6px] border border-[#E5EAED] bg-white px-3 py-2 text-xs">
                  <span className="font-mono text-[#74818A]">{omiseInitial.maskedWebhookSecret}</span>
                  <button
                    type="button"
                    onClick={() => setIsReplacingOmiseWebhook(true)}
                    className="text-xs font-semibold text-[#00A699] hover:underline cursor-pointer"
                  >
                    Replace Secret
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="password"
                    autoComplete="new-password"
                    value={newOmiseWebhook}
                    onChange={(e) => setNewOmiseWebhook(e.target.value)}
                    placeholder="Enter Omise webhook signature secret"
                    className="w-full rounded-[6px] border border-[#D5DDE2] bg-white px-3 py-2 text-xs font-mono text-[#18282A] focus:border-[#00A699] focus:outline-none focus:ring-1 focus:ring-[#00A699]"
                  />
                  {isReplacingOmiseWebhook && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsReplacingOmiseWebhook(false);
                        setNewOmiseWebhook("");
                      }}
                      className="text-xs text-[#74818A] hover:underline cursor-pointer"
                    >
                      Cancel replacement
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Omise Enable Toggle */}
            <div className="flex items-center justify-between rounded-[8px] border border-[#F0F4F6] p-4">
              <div>
                <h4 className="text-xs font-bold text-[#18282A]">Enable Omise Card Payment Gateway</h4>
                <p className="text-xs text-[#74818A]">
                  Allow customers to pay via Credit/Debit card using Omise.js checkout and public payment links.
                </p>
              </div>
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  type="checkbox"
                  checked={omiseEnabled}
                  onChange={(e) => setOmiseEnabled(e.target.checked)}
                  className="peer sr-only"
                />
                <div className="h-6 w-11 rounded-full bg-[#D5DDE2] peer-checked:bg-[#00A699] peer-focus:outline-none after:absolute after:top-[2px] after:left-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all after:content-[''] peer-checked:after:translate-x-full"></div>
              </label>
            </div>
          </div>

          {/* Action Toolbar */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[#F0F4F6] pt-5">
            <div className="flex items-center gap-2 text-xs">
              {isDirty ? (
                <span className="inline-flex items-center gap-1.5 font-medium text-[#D97706]">
                  <AlertCircle className="h-4 w-4" /> You have unsaved payment credentials
                </span>
              ) : (
                <span className="text-[#74818A]">Configuration is securely stored and active.</span>
              )}
            </div>
            <button
              type="submit"
              disabled={isLoading || !isDirty}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#00A699] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#008f84] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" /> Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" /> Save Omise Settings
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Live Mode Confirmation Modal */}
      {showLiveConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-[12px] bg-white p-6 shadow-xl animate-in fade-in zoom-in-95">
            <div className="flex items-start gap-4">
              <div className="rounded-full bg-[#FFF0E6] p-3 text-[#FF5A5F]">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div className="space-y-2">
                <h3 className="font-outfit text-lg font-bold text-[#18282A]">
                  Confirm Activation of Live Payment Mode
                </h3>
                <p className="text-xs text-[#484848] leading-relaxed">
                  You are about to switch the PhuketTours payment gateway to <strong className="text-[#FF5A5F]">LIVE PRODUCTION MODE</strong>. Real payment charges will be executed on customer credit and debit cards via Omise.
                </p>
                <div className="mt-4 rounded-[8px] bg-[#FFF5F5] border border-[#FED7D7] p-3 text-xs text-[#9B2C2C]">
                  Please ensure you have entered valid live credentials (<code className="font-mono">pkey_...</code> and <code className="font-mono">skey_...</code>) and verified your Omise merchant account status.
                </div>
                <label className="mt-4 flex items-center gap-2.5 cursor-pointer pt-2">
                  <input
                    type="checkbox"
                    checked={liveModeConfirmed}
                    onChange={(e) => setLiveModeConfirmed(e.target.checked)}
                    className="h-4 w-4 rounded border-[#D5DDE2] text-[#FF5A5F] focus:ring-[#FF5A5F]"
                  />
                  <span className="text-xs font-semibold text-[#18282A]">
                    I confirm that I want to activate Live Production Mode.
                  </span>
                </label>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 border-t border-[#F0F4F6] pt-4">
              <button
                type="button"
                onClick={() => {
                  setShowLiveConfirmModal(false);
                  setLiveModeConfirmed(false);
                }}
                className="rounded-[8px] border border-[#D5DDE2] bg-white px-4 py-2 text-xs font-semibold text-[#484848] hover:bg-[#F8FAFB]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!liveModeConfirmed || isLoading}
                onClick={() => performSave(true)}
                className="rounded-[8px] bg-[#FF5A5F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#e0484d] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "Activating..." : "Confirm & Save Live Mode"}
              </button>
            </div>
          </div>
        </div>
      )}
      <CheckoutPaymentMethodsSection />
    </>
  );
}