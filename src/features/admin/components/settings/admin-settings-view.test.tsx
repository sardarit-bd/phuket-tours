/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { AdminSettingsView } from "./admin-settings-view";
import * as adminApiModule from "@/features/admin/api/admin-api";
import type { SystemSettingsOverview } from "../../types/admin-settings";

vi.mock("./checkout-payment-methods-section", () => ({
  CheckoutPaymentMethodsSection: () => (
    <div data-testid="checkout-payment-methods-section">Checkout Payment Methods</div>
  ),
}));

const MOCK_SETTINGS_OVERVIEW: SystemSettingsOverview = {
  general: {
    platformName: "PhuketTours",
    supportEmail: "support@phukettours.com",
    supportPhone: "+66 76 123 4567",
    defaultCurrency: "THB",
    timezone: "Asia/Bangkok",
    defaultLanguage: "en",
    maintenanceMode: false,
    isCustomized: true,
  },
  payment: {
    activeProvider: "omise",
    providerName: "Omise Card Payment",
    enabled: true,
    environment: "sandbox",
    publishableKey: "pkey_test_1234567890",
    hasSecretKey: true,
    maskedSecretKey: "••••••••••••3210",
    merchantId: "acct_test123",
    omise: {
      enabled: true,
      environment: "sandbox",
      publicKey: "pkey_test_1234567890",
      hasSecretKey: true,
      maskedSecretKey: "••••••••••••3210",
      hasWebhookSecret: true,
      maskedWebhookSecret: "••••••••••••whsec",
      configured: true,
      source: "database",
    },
    stripe: {
      enabled: true,
      environment: "sandbox",
      publishableKey: "pk_test_1234567890",
      hasSecretKey: true,
      maskedSecretKey: "••••••••••••3210",
      hasWebhookSecret: true,
      maskedWebhookSecret: "••••••••••••whsec",
      configured: true,
      source: "database",
    },
    paypal: {
      enabled: false,
      environment: "sandbox",
      clientId: "",
      hasClientSecret: false,
      maskedClientSecret: "",
      webhookId: "",
      configured: false,
      source: "none",
    },
    isCustomized: true,
  },
  webhook: {
    endpointUrl: "https://api.phukettours.com/api/v1/webhooks/payment",
    hasSigningSecret: true,
    maskedSigningSecret: "••••••••••••whsec",
    enabled: true,
    lastEventAt: "2026-11-02T10:00:00.000Z",
    lastEventType: "payment_intent.succeeded",
    lastVerifiedAt: "2026-11-02T10:00:00.000Z",
    lastEventStatus: "VERIFIED",
    isCustomized: true,
  },
  cloudinary: {
    cloudName: "dg83pvgls",
    apiKey: "123456789012345",
    hasApiSecret: true,
    maskedApiSecret: "••••••••••••abcd",
    folder: "phukettours/tours",
    maxFileSizeBytes: 10 * 1024 * 1024,
    allowedFormats: ["jpg", "jpeg", "png", "webp", "avif"],
    connectionStatus: "VERIFIED",
    lastVerifiedAt: "2026-11-02T09:30:00.000Z",
    isCustomized: true,
  },
  smtp: {
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    user: "noreply@phukettours.com",
    hasPass: true,
    maskedPass: "••••••••••••pass",
    fromEmail: "noreply@phukettours.com",
    fromName: "PhuketTours",
    enabled: true,
    connectionStatus: "VERIFIED",
    lastVerifiedAt: "2026-11-02T09:30:00.000Z",
    isCustomized: true,
  },
  serverTime: "2026-11-02T17:00:00.000Z",
};

describe("AdminSettingsView Integration", () => {
  const mockUpdateGeneral = vi.fn();
  const mockUpdatePayment = vi.fn();
  const mockUpdateWebhook = vi.fn();
  const mockUpdateCloudinary = vi.fn();
  const mockTestCloudinary = vi.fn();
  const mockUpdateSmtp = vi.fn();
  const mockTestSmtp = vi.fn();
  const mockSendTestEmail = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();

    vi.spyOn(adminApiModule, "useGetAdminSettingsQuery").mockReturnValue({
      data: { success: true, data: MOCK_SETTINGS_OVERVIEW },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    vi.spyOn(adminApiModule, "useUpdateAdminGeneralSettingsMutation").mockReturnValue([
      mockUpdateGeneral,
      { isLoading: false },
    ] as any);

    vi.spyOn(adminApiModule, "useUpdateAdminPaymentSettingsMutation").mockReturnValue([
      mockUpdatePayment,
      { isLoading: false },
    ] as any);

    vi.spyOn(adminApiModule, "useUpdateAdminWebhookSettingsMutation").mockReturnValue([
      mockUpdateWebhook,
      { isLoading: false },
    ] as any);

    vi.spyOn(adminApiModule, "useUpdateAdminCloudinarySettingsMutation").mockReturnValue([
      mockUpdateCloudinary,
      { isLoading: false },
    ] as any);

    vi.spyOn(adminApiModule, "useTestAdminCloudinaryConnectionMutation").mockReturnValue([
      mockTestCloudinary,
      { isLoading: false },
    ] as any);

    vi.spyOn(adminApiModule, "useUpdateAdminSmtpSettingsMutation").mockReturnValue([
      mockUpdateSmtp,
      { isLoading: false },
    ] as any);

    vi.spyOn(adminApiModule, "useTestAdminSmtpConnectionMutation").mockReturnValue([
      mockTestSmtp,
      { isLoading: false },
    ] as any);

    vi.spyOn(adminApiModule, "useSendAdminTestEmailMutation").mockReturnValue([
      mockSendTestEmail,
      { isLoading: false },
    ] as any);
  });

  it("renders the settings dashboard with the 6 active navigation tabs (Audit Logs completely removed)", () => {
    render(<AdminSettingsView />);

    expect(screen.getByText("System Settings & Security Center")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Profile$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^General Settings$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Payment Gateway$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Webhook Configuration$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Cloudinary Settings$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Email & SMTP$/i })).toBeInTheDocument();

    // Security & Audit Logs must NOT be present
    expect(screen.queryByRole("button", { name: /Security & Audit Logs/i })).not.toBeInTheDocument();
  });

  it("renders General Settings initially and does NOT contain any native HTML select elements", () => {
    const { container } = render(<AdminSettingsView />);

    expect(screen.getByText("Platform & Brand Identity")).toBeInTheDocument();
    expect(screen.getByDisplayValue("PhuketTours")).toBeInTheDocument();

    // Verify ZERO native HTML select elements
    const nativeSelects = container.querySelectorAll("select");
    expect(nativeSelects.length).toBe(0);

    // Verify CustomSelect comboboxes are used instead
    const customSelectButtons = screen.getAllByRole("combobox");
    expect(customSelectButtons.length).toBeGreaterThan(0);
  });

  it("switches to Payment Gateway tab, renders Omise Card Payment section and displays masked secret key safely", () => {
    render(<AdminSettingsView />);

    fireEvent.click(screen.getByRole("button", { name: /Payment Gateway/i }));

    expect(screen.getByText("Omise Gateway Configuration")).toBeInTheDocument();
    expect(screen.getByText("Omise Card Payment")).toBeInTheDocument();
    expect(screen.queryByText("Stripe Gateway Configuration")).not.toBeInTheDocument();
    expect(screen.queryByText("PayPal Gateway Configuration")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("pkey_test_1234567890")).toBeInTheDocument();

    // Masked value should be visible
    expect(screen.getByText("••••••••••••3210")).toBeInTheDocument();
    expect(screen.getByText(/Key Saved & Active/i)).toBeInTheDocument();
  });

  it("switches to Webhook Configuration tab and allows copying endpoint URL", () => {
    render(<AdminSettingsView />);

    fireEvent.click(screen.getByRole("button", { name: /Webhook Configuration/i }));

    expect(
      screen.getByText("Payment Webhook & Asynchronous Event Processing")
    ).toBeInTheDocument();
    expect(
      screen.getByDisplayValue("https://api.phukettours.com/api/v1/webhooks/payment")
    ).toBeInTheDocument();
    expect(screen.getByText(/Copy URL/i)).toBeInTheDocument();
  });

  it("switches to Cloudinary tab and provides test connection action", () => {
    render(<AdminSettingsView />);

    fireEvent.click(screen.getByRole("button", { name: /Cloudinary Settings/i }));

    expect(screen.getByText(/Cloudinary Media Storage Configuration/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue("dg83pvgls")).toBeInTheDocument();
    expect(screen.getByText("••••••••••••abcd")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Test Cloudinary Connection/i })
    ).toBeInTheDocument();
  });

  it("switches to Email & SMTP tab and shows test connection & test email buttons", () => {
    render(<AdminSettingsView />);

    fireEvent.click(screen.getByRole("button", { name: /Email & SMTP/i }));

    expect(
      screen.getByText(/Email Delivery & SMTP Configuration/i)
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue("smtp.gmail.com")).toBeInTheDocument();
    expect(screen.getByText("••••••••••••pass")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Test Connection/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Send Test Email/i })).toBeInTheDocument();
  });
});
