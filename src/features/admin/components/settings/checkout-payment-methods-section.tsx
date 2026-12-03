"use client";

import React, { useEffect, useState } from "react";
import { Save, Plus, Trash2, CheckCircle2, AlertCircle } from "lucide-react";
import {
  useGetCheckoutPaymentMethodsQuery,
  useUpdateCheckoutPaymentMethodsMutation,
} from "../../api/admin-api";

interface CryptoAsset {
  symbol: string;
  name: string;
  network: string;
  walletAddress: string;
  qrCodeUrl?: string;
  instructions?: string;
  conversionRule: string;
  enabled: boolean;
}

interface MethodDetail {
  enabled: boolean;
  paymentLinkUrl?: string;
  accountHolderName?: string;
  supportedCurrency?: string;
  instructions: string;
  emailContent: string;
  accountDetails?: string;
  proofRequired?: boolean;
  referenceRequired?: boolean;
}

interface CheckoutPaymentMethodsForm {
  minimumDepositPercentage: number;
  creditCardLinkMode: "AUTOMATIC" | "MANUAL";
  creditCardLink: MethodDetail;
  wise: MethodDetail;
  revolut: MethodDetail;
  crypto: MethodDetail & {
    assets: CryptoAsset[];
    exchangeInstructions: string;
  };
  cashOffice: MethodDetail;
  paypal: MethodDetail;
  bankTransfer: MethodDetail;
  omise: { enabled: boolean; instructions: string };
  stripe: { enabled: boolean; instructions: string };
}

const DEFAULT_FORM: CheckoutPaymentMethodsForm = {
  minimumDepositPercentage: 50,
  creditCardLinkMode: "AUTOMATIC",
  creditCardLink: { enabled: true, instructions: "", emailContent: "" },
  wise: {
    enabled: false,
    paymentLinkUrl: "",
    accountHolderName: "",
    supportedCurrency: "THB",
    accountDetails: "",
    instructions: "",
    emailContent: "",
    proofRequired: true,
    referenceRequired: true,
  },
  revolut: {
    enabled: false,
    paymentLinkUrl: "",
    accountHolderName: "",
    supportedCurrency: "THB",
    accountDetails: "",
    instructions: "",
    emailContent: "",
    proofRequired: true,
    referenceRequired: true,
  },
  crypto: {
    enabled: false,
    assets: [],
    exchangeInstructions: "",
    instructions: "",
    emailContent: "",
    proofRequired: true,
    referenceRequired: true,
  },
  cashOffice: { enabled: true, instructions: "", emailContent: "" },
  paypal: { enabled: true, instructions: "", emailContent: "" },
  bankTransfer: { enabled: true, accountDetails: "", instructions: "", emailContent: "", proofRequired: false },
  omise: { enabled: true, instructions: "" },
  stripe: { enabled: true, instructions: "" },
};

export function CheckoutPaymentMethodsSection() {
  const { data: response, isLoading: isFetching } = useGetCheckoutPaymentMethodsQuery();
  const [updateMethods, { isLoading: isSaving }] = useUpdateCheckoutPaymentMethodsMutation();
  const [form, setForm] = useState<CheckoutPaymentMethodsForm>(DEFAULT_FORM);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    const raw = response?.data as Partial<CheckoutPaymentMethodsForm> | undefined;
    if (raw) {
      setForm({
        ...DEFAULT_FORM,
        ...raw,
        creditCardLink: { ...DEFAULT_FORM.creditCardLink, ...(raw.creditCardLink || {}) },
        wise: { ...DEFAULT_FORM.wise, ...(raw.wise || {}) },
        revolut: { ...DEFAULT_FORM.revolut, ...(raw.revolut || {}) },
        crypto: {
          ...DEFAULT_FORM.crypto,
          ...(raw.crypto || {}),
          assets: Array.isArray(raw.crypto?.assets) ? raw.crypto.assets : [],
        },
        cashOffice: { ...DEFAULT_FORM.cashOffice, ...(raw.cashOffice || {}) },
        paypal: { ...DEFAULT_FORM.paypal, ...(raw.paypal || {}) },
        bankTransfer: { ...DEFAULT_FORM.bankTransfer, ...(raw.bankTransfer || {}) },
        omise: { ...DEFAULT_FORM.omise, ...(raw.omise || {}) },
        stripe: { ...DEFAULT_FORM.stripe, ...(raw.stripe || {}) },
      });
    }
  }, [response]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBanner(null);
    try {
      await updateMethods(form as unknown as Record<string, unknown>).unwrap();
      setBanner({ type: "success", text: "Checkout payment methods & instructions saved." });
    } catch (err: unknown) {
      const msg = (err as { data?: { message?: string } })?.data?.message || "Failed to save payment methods.";
      setBanner({ type: "error", text: msg });
    }
  };

  const addCryptoAsset = () => {
    setForm((prev) => ({
      ...prev,
      crypto: {
        ...prev.crypto,
        assets: [
          ...prev.crypto.assets,
          {
            symbol: "",
            name: "",
            network: "",
            walletAddress: "",
            qrCodeUrl: "",
            instructions: "",
            conversionRule: "",
            enabled: true,
          },
        ],
      },
    }));
  };

  const updateCryptoAsset = (index: number, patch: Partial<CryptoAsset>) => {
    setForm((prev) => ({
      ...prev,
      crypto: {
        ...prev.crypto,
        assets: prev.crypto.assets.map((a, i) => (i === index ? { ...a, ...patch } : a)),
      },
    }));
  };

  const removeCryptoAsset = (index: number) => {
    setForm((prev) => ({
      ...prev,
      crypto: {
        ...prev.crypto,
        assets: prev.crypto.assets.filter((_, i) => i !== index),
      },
    }));
  };

  return (
    <form
      onSubmit={handleSave}
      className="mt-6 rounded-[12px] border border-[#EBEBEB] bg-white p-6 space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EBEBEB] pb-4">
        <div>
          <h3 className="text-base font-bold text-[#222222]">
            Checkout Payment Methods & Customer Instructions
          </h3>
          <p className="text-xs text-[#717171]">
            Configure enabled checkout methods, minimum deposit %, Wise/Revolut/Crypto details, and email instructions.
          </p>
        </div>
        <button
          type="submit"
          disabled={isSaving || isFetching}
          className="inline-flex items-center gap-2 rounded-[8px] bg-[#007D8A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#006670] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          {isSaving ? "Saving..." : "Save Checkout Methods"}
        </button>
      </div>

      {banner && (
        <div
          className={`flex items-center gap-2 rounded-[8px] px-3 py-2 text-xs font-medium ${
            banner.type === "success"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          {banner.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{banner.text}</span>
        </div>
      )}

      {/* Deposit & Credit Card Link */}
      <div className="rounded-[10px] border border-[#EBEBEB] p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#222222]">
            Pay Deposit By Secure Credit Card Link
          </h4>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#222222]">
            <input
              type="checkbox"
              checked={form.creditCardLink.enabled}
              onChange={(e) =>
                setForm({
                  ...form,
                  creditCardLink: { ...form.creditCardLink, enabled: e.target.checked },
                })
              }
            />
            Enabled
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#484848] mb-1">
              Minimum Deposit Percentage (%)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.minimumDepositPercentage}
              onChange={(e) =>
                setForm({ ...form, minimumDepositPercentage: Number(e.target.value) || 50 })
              }
              className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#484848] mb-1">
              Credit Card Link Mode
            </label>
            <select
              value={form.creditCardLinkMode}
              onChange={(e) =>
                setForm({
                  ...form,
                  creditCardLinkMode: e.target.value as "AUTOMATIC" | "MANUAL",
                })
              }
              className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
            >
              <option value="AUTOMATIC">Automatic (Provider / Hosted Link)</option>
              <option value="MANUAL">Manual (Admin Creates & Sends Link)</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#484848] mb-1">
              Customer-Facing Instructions
            </label>
            <textarea
              rows={2}
              value={form.creditCardLink.instructions}
              onChange={(e) =>
                setForm({
                  ...form,
                  creditCardLink: { ...form.creditCardLink, instructions: e.target.value },
                })
              }
              className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#484848] mb-1">
              Booking Email Content
            </label>
            <textarea
              rows={2}
              value={form.creditCardLink.emailContent}
              onChange={(e) =>
                setForm({
                  ...form,
                  creditCardLink: { ...form.creditCardLink, emailContent: e.target.value },
                })
              }
              className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Wise & Revolut */}
      {(["wise", "revolut"] as const).map((key) => {
        const label = key === "wise" ? "Wise Transfer (Full THB)" : "Revolut Transfer (Full THB)";
        const item = form[key];
        return (
          <div key={key} className="rounded-[10px] border border-[#EBEBEB] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-[#222222]">{label}</h4>
              <div className="flex items-center gap-4">
                <label className="inline-flex items-center gap-1.5 text-xs text-[#484848]">
                  <input
                    type="checkbox"
                    checked={Boolean(item.referenceRequired)}
                    onChange={(e) =>
                      setForm({ ...form, [key]: { ...item, referenceRequired: e.target.checked } })
                    }
                  />
                  Reference Required
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#484848]">
                  <input
                    type="checkbox"
                    checked={Boolean(item.proofRequired)}
                    onChange={(e) =>
                      setForm({ ...form, [key]: { ...item, proofRequired: e.target.checked } })
                    }
                  />
                  Proof Required
                </label>
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#222222]">
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    onChange={(e) =>
                      setForm({ ...form, [key]: { ...item, enabled: e.target.checked } })
                    }
                  />
                  Enabled
                </label>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#484848] mb-1">
                  Payment Link URL
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={item.paymentLinkUrl || ""}
                  onChange={(e) =>
                    setForm({ ...form, [key]: { ...item, paymentLinkUrl: e.target.value } })
                  }
                  className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#484848] mb-1">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  value={item.accountHolderName || ""}
                  onChange={(e) =>
                    setForm({ ...form, [key]: { ...item, accountHolderName: e.target.value } })
                  }
                  className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#484848] mb-1">
                  Supported Currency
                </label>
                <input
                  type="text"
                  value={item.supportedCurrency || "THB"}
                  onChange={(e) =>
                    setForm({ ...form, [key]: { ...item, supportedCurrency: e.target.value } })
                  }
                  className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-[#484848] mb-1">
                  Account Details
                </label>
                <textarea
                  rows={3}
                  value={item.accountDetails || ""}
                  onChange={(e) =>
                    setForm({ ...form, [key]: { ...item, accountDetails: e.target.value } })
                  }
                  className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#484848] mb-1">
                  Customer Instructions
                </label>
                <textarea
                  rows={3}
                  value={item.instructions}
                  onChange={(e) =>
                    setForm({ ...form, [key]: { ...item, instructions: e.target.value } })
                  }
                  className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#484848] mb-1">
                  Booking Email Content
                </label>
                <textarea
                  rows={3}
                  value={item.emailContent}
                  onChange={(e) =>
                    setForm({ ...form, [key]: { ...item, emailContent: e.target.value } })
                  }
                  className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        );
      })}

      {/* Crypto */}
      <div className="rounded-[10px] border border-[#EBEBEB] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[#222222]">Crypto Transfer</h4>
          <div className="flex items-center gap-4">
            <label className="inline-flex items-center gap-1.5 text-xs text-[#484848]">
              <input
                type="checkbox"
                checked={Boolean(form.crypto.proofRequired)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    crypto: { ...form.crypto, proofRequired: e.target.checked },
                  })
                }
              />
              Proof Required
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#222222]">
              <input
                type="checkbox"
                checked={form.crypto.enabled}
                onChange={(e) =>
                  setForm({ ...form, crypto: { ...form.crypto, enabled: e.target.checked } })
                }
              />
              Enabled
            </label>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#484848] mb-1">
              Exchange / Conversion Instructions
            </label>
            <textarea
              rows={2}
              value={form.crypto.exchangeInstructions}
              onChange={(e) =>
                setForm({
                  ...form,
                  crypto: { ...form.crypto, exchangeInstructions: e.target.value },
                })
              }
              className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#484848] mb-1">
              Customer Instructions
            </label>
            <textarea
              rows={2}
              value={form.crypto.instructions}
              onChange={(e) =>
                setForm({
                  ...form,
                  crypto: { ...form.crypto, instructions: e.target.value },
                })
              }
              className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#484848] mb-1">
              Booking Email Content
            </label>
            <textarea
              rows={2}
              value={form.crypto.emailContent}
              onChange={(e) =>
                setForm({
                  ...form,
                  crypto: { ...form.crypto, emailContent: e.target.value },
                })
              }
              className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#484848]">Configured Crypto Assets</span>
            <button
              type="button"
              onClick={addCryptoAsset}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#D5DDE2] px-2.5 py-1 text-xs font-medium text-[#222222] hover:bg-[#F8FAFB]"
            >
              <Plus className="h-3 w-3" /> Add Asset
            </button>
          </div>
          {form.crypto.assets.map((asset, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 gap-2 rounded-[8px] border border-[#EBEBEB] bg-[#FAFAFA] p-3 sm:grid-cols-6"
            >
              <input
                placeholder="Asset Name (e.g. Tether)"
                value={asset.name}
                onChange={(e) => updateCryptoAsset(idx, { name: e.target.value })}
                className="rounded-[6px] border border-[#D5DDE2] bg-white px-2 py-1.5 text-xs"
              />
              <input
                placeholder="Symbol (e.g. USDT)"
                value={asset.symbol}
                onChange={(e) => updateCryptoAsset(idx, { symbol: e.target.value })}
                className="rounded-[6px] border border-[#D5DDE2] bg-white px-2 py-1.5 text-xs"
              />
              <input
                placeholder="Network (e.g. TRC20)"
                value={asset.network}
                onChange={(e) => updateCryptoAsset(idx, { network: e.target.value })}
                className="rounded-[6px] border border-[#D5DDE2] bg-white px-2 py-1.5 text-xs"
              />
              <input
                placeholder="Wallet Address"
                value={asset.walletAddress}
                onChange={(e) => updateCryptoAsset(idx, { walletAddress: e.target.value })}
                className="sm:col-span-2 rounded-[6px] border border-[#D5DDE2] bg-white px-2 py-1.5 text-xs"
              />
              <input
                placeholder="QR Code URL (optional)"
                value={asset.qrCodeUrl || ""}
                onChange={(e) => updateCryptoAsset(idx, { qrCodeUrl: e.target.value })}
                className="rounded-[6px] border border-[#D5DDE2] bg-white px-2 py-1.5 text-xs"
              />
              <input
                placeholder="Customer Instructions"
                value={asset.instructions || ""}
                onChange={(e) => updateCryptoAsset(idx, { instructions: e.target.value })}
                className="sm:col-span-2 rounded-[6px] border border-[#D5DDE2] bg-white px-2 py-1.5 text-xs"
              />
              <input
                placeholder="Conversion Rule"
                value={asset.conversionRule}
                onChange={(e) => updateCryptoAsset(idx, { conversionRule: e.target.value })}
                className="rounded-[6px] border border-[#D5DDE2] bg-white px-2 py-1.5 text-xs"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1 text-xs">
                  <input
                    type="checkbox"
                    checked={asset.enabled}
                    onChange={(e) => updateCryptoAsset(idx, { enabled: e.target.checked })}
                  />
                  On
                </label>
                <button
                  type="button"
                  onClick={() => removeCryptoAsset(idx)}
                  className="text-red-600 hover:text-red-700"
                  aria-label="Remove crypto asset"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Cash at Office & PayPal */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-[10px] border border-[#EBEBEB] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#222222]">Pay Cash At Office</h4>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.cashOffice.enabled}
                onChange={(e) =>
                  setForm({
                    ...form,
                    cashOffice: { ...form.cashOffice, enabled: e.target.checked },
                  })
                }
              />
              Enabled
            </label>
          </div>
          <textarea
            rows={2}
            placeholder="Office cash payment instructions"
            value={form.cashOffice.instructions}
            onChange={(e) =>
              setForm({
                ...form,
                cashOffice: { ...form.cashOffice, instructions: e.target.value },
              })
            }
            className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
          />
        </div>
        <div className="rounded-[10px] border border-[#EBEBEB] p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold text-[#222222]">Pay With PayPal</h4>
            <label className="inline-flex items-center gap-1.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.paypal.enabled}
                onChange={(e) =>
                  setForm({ ...form, paypal: { ...form.paypal, enabled: e.target.checked } })
                }
              />
              Enabled
            </label>
          </div>
          <textarea
            rows={2}
            placeholder="PayPal customer instructions"
            value={form.paypal.instructions}
            onChange={(e) =>
              setForm({
                ...form,
                paypal: { ...form.paypal, instructions: e.target.value },
              })
            }
            className="w-full rounded-[8px] border border-[#D5DDE2] px-3 py-2 text-xs"
          />
        </div>
      </div>
    </form>
  );
}
